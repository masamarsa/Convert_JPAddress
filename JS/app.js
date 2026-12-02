(() => {
	"use strict";

	const form = document.getElementById("addressForm");
	const input = document.getElementById("getAddress");
	const areaResult = document.getElementById("result_1");
	const numberResult = document.getElementById("result_2");

	function splitAddress(value) {
		const address = value.trim();
		const blockPattern = /[0-9０-９]+(?:[ \u3000]*(?:丁目|番地(?:の|[-－])?|番|[-‐‑‒–—−－―ー])[ \u3000]*[0-9０-９]+)*(?:[ \u3000]*(?:丁目|番地|番(?![町街館])|号(?![館室棟線])))?/gu;

		for (const match of address.matchAll(blockPattern)) {
			const end = match.index + match[0].length;
			const remainder = address.slice(end);
			const hasBlockNotation = /[^0-9０-９]/u.test(match[0]);
			if (!hasBlockNotation && remainder && !/^\s/u.test(remainder)) {
				continue;
			}

			const number = match[0]
				.normalize("NFKC")
				.replace(/(?:丁目|番地の?|番|[-‐‑‒–—−－―ー])[ -]*/gu, "-")
				.replace(/\s+|号$/gu, "")
				.replace(/-$/u, "");

			return [address.slice(0, match.index).trimEnd(), number + remainder];
		}

		return [address, ""];
	}

	function clearResults() {
		areaResult.textContent = "";
		numberResult.textContent = "";
	}

	input.addEventListener("input", () => {
		input.setCustomValidity("");
		clearResults();
	});

	form.addEventListener("submit", (event) => {
		event.preventDefault();

		if (!input.value.trim()) {
			input.setCustomValidity("住所を入力してください。");
			input.reportValidity();
			return;
		}

		const [area, number] = splitAddress(input.value);
		areaResult.textContent = area;
		numberResult.textContent = number;
	});
})();
