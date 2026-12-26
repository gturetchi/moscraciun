# Deployment

Visitor → Cloudflare → nginx on the VPS → Docker (`127.0.0.1:3100`) → its own PostgreSQL.

Every push to `main` runs the checks, builds an image and deploys it. The site is separate from
everything else on the server: own containers, own database, no public ports.

## One-time setup

### 1. On the VPS

Check that the basics are there and that nothing uses port 3100:

```sh
uname -m                       # expected: x86_64
docker compose version         # if missing: https://docs.docker.com/engine/install/
nginx -v
sudo ss -ltnp | grep 3100      # expected: no output
```

Create the deploy user and folder. Members of the `docker` group can control the whole server, which
is why step 3 limits the key to a single script.

```sh
sudo useradd --create-home --shell /bin/sh deploy
sudo usermod -aG docker deploy
sudo install -d -o root -g deploy -m 750 /opt/moscraciun
sudo install -o deploy -g deploy -m 600 /dev/null /opt/moscraciun/release.env
sudo install -d -o deploy -g deploy -m 700 /opt/moscraciun/backups
```

### 2. Copy the server files

From the project folder on your computer:

```sh
scp deploy/compose.yaml deploy/deploy.sh deploy/backup.sh deploy/nginx.conf YOU@SERVER:/tmp/
```

On the VPS:

```sh
cd /tmp
sudo install -o root -g deploy -m 640 compose.yaml /opt/moscraciun/
sudo install -o root -g deploy -m 750 deploy.sh backup.sh /opt/moscraciun/
echo "POSTGRES_PASSWORD=$(openssl rand -hex 24)" | sudo install -o root -g deploy -m 640 /dev/stdin /opt/moscraciun/.env
```

Repeat the first two lines whenever these files change; GitHub cannot change them by itself.

### 3. The deploy key

On your computer, create a key used for nothing else:

```sh
ssh-keygen -t ed25519 -N '' -C moscraciun-deploy -f ~/.ssh/moscraciun_deploy
cat ~/.ssh/moscraciun_deploy.pub
```

On the VPS, allow it to run only the deploy script. Replace `PUBLIC_KEY` with the line printed above:

```sh
sudo install -d -o deploy -g deploy -m 700 /home/deploy/.ssh
echo 'restrict,command="/opt/moscraciun/deploy.sh" PUBLIC_KEY' | sudo install -o deploy -g deploy -m 600 /dev/stdin /home/deploy/.ssh/authorized_keys
```

### 4. GitHub

First, in **Settings → Environments**, create `production` and limit it to the `main` branch.
Then add these secrets to it:

| Secret            | Value                                                      |
| ----------------- | ---------------------------------------------------------- |
| `SSH_KEY`         | contents of `~/.ssh/moscraciun_deploy` (the private key)   |
| `SSH_TARGET`      | `deploy@` and the server's real IP address, not the domain |
| `SSH_KNOWN_HOSTS` | output of `ssh-keyscan -p 22 SERVER_IP`                    |
| `SSH_PORT`        | only if SSH does not use port 22                           |

### 5. Cloudflare and nginx

1. **DNS:** add an `A` record `moscraciun` with the server IP, proxied (orange cloud).
2. **SSL/TLS → Origin Server:** create a certificate for `*.prasada.md` and `prasada.md`. Save it on
   the VPS as `/etc/ssl/cloudflare/prasada.md.pem` and `/etc/ssl/cloudflare/prasada.md.key`, the key
   readable by root only.
3. **Encryption mode:** use **Full (strict)**. The setting covers all of `prasada.md`, so check that
   its other sites have valid certificates first, or add a Configuration Rule for this subdomain only.

```sh
sudo cp /tmp/nginx.conf /etc/nginx/sites-available/moscraciun.prasada.md
sudo ln -s /etc/nginx/sites-available/moscraciun.prasada.md /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

### 6. Daily backup

```sh
echo '15 3 * * * deploy /opt/moscraciun/backup.sh' | sudo tee /etc/cron.d/moscraciun
```

## Everyday use

On the VPS, `cd /opt/moscraciun` first and define this shortcut:

```sh
dc() { sudo docker compose --env-file .env --env-file release.env "$@"; }
```

| Task                     | Command                                                                                   |
| ------------------------ | ----------------------------------------------------------------------------------------- |
| Logs                     | `dc logs --tail 100 -f app`                                                               |
| Read the letters         | `dc exec db psql -U moscraciun -c 'select * from wish order by id desc limit 20'`         |
| Delete a letter          | `dc exec db psql -U moscraciun -c 'delete from wish where id = 123'`                      |
| Restore a backup         | `dc exec -T db pg_restore -U moscraciun -d moscraciun --clean --if-exists < backups/FILE` |
| Return to an old version | Revert the commit on GitHub and push                                                      |
