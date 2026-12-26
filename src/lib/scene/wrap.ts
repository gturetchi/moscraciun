/** Breaks text into lines no wider than `width`; anything past `maxLines` ends in "…". */
export function wrapText(
	text: string,
	width: number,
	maxLines: number,
	measure: (text: string) => number
) {
	const lines: string[] = [];
	for (const paragraph of text.split('\n')) {
		let line = '';
		for (const word of paragraph.split(/\s+/).filter(Boolean)) {
			const joined = line ? `${line} ${word}` : word;
			if (measure(joined) <= width) {
				line = joined;
				continue;
			}
			if (line) lines.push(line);
			line = '';
			// A single word wider than the paper is split between characters.
			for (const character of word) {
				if (line && measure(line + character) > width) {
					lines.push(line);
					line = '';
				}
				line += character;
			}
		}
		if (line) lines.push(line);
		if (lines.length > maxLines) break;
	}
	if (lines.length <= maxLines) return lines;

	let last = lines[maxLines - 1];
	while (last && measure(`${last}…`) > width) last = [...last].slice(0, -1).join('');
	return [...lines.slice(0, maxLines - 1), `${last.trimEnd()}…`];
}
