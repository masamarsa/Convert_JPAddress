(() => {
	"use strict";

	const form = document.getElementById("addressForm");
	const input = document.getElementById("getAddress");
	const areaResult = document.getElementById("result_1");
	const numberResult = document.getElementById("result_2");
	const separator = document.getElementById("separator");
	const combinedResult = document.getElementById("combinedResult");
	const copyStatus = document.getElementById("copyStatus");
	const copyButtons = document.querySelectorAll("[data-copy-target]");
	const delimiters = { space: " ", comma: ",", tab: "\t" };
	let copyRequest = 0;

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

	function quoteCsvField(value) {
		return /[",\r\n]/u.test(value) ? '"' + value.replaceAll('"', '""') + '"' : value;
	}

	function updateCombinedResult() {
		const fields = [areaResult.textContent, numberResult.textContent].filter(Boolean);
		const delimiter = delimiters[separator.value];

		if (separator.value === "comma") {
			combinedResult.textContent = fields.map(quoteCsvField).join(delimiter);
		} else {
			combinedResult.textContent = fields.join(delimiter);
		}

		copyRequest += 1;
		copyStatus.textContent = "";

		for (const button of copyButtons) {
			button.disabled = !document.getElementById(button.dataset.copyTarget).textContent;
		}
	}

	function updateResults(area, number) {
		areaResult.textContent = area;
		numberResult.textContent = number;
		updateCombinedResult();
	}

	function copyWithSelection(value, button) {
		const buffer = document.createElement("textarea");
		buffer.value = value;
		buffer.readOnly = true;
		buffer.className = "clipboard-buffer";
		document.body.append(buffer);
		buffer.select();

		try {
			return document.execCommand("copy");
		} catch {
			return false;
		} finally {
			buffer.remove();
			button.focus({ preventScroll: true });
		}
	}

	for (const button of copyButtons) {
		button.addEventListener("click", async () => {
			const result = document.getElementById(button.dataset.copyTarget);
			const request = ++copyRequest;
			copyStatus.textContent = "";
			let copied = false;

			try {
				await navigator.clipboard.writeText(result.textContent);
				copied = true;
			} catch {
				if (request !== copyRequest) return;
				copied = copyWithSelection(result.textContent, button);
			}

			if (request === copyRequest) {
				copyStatus.textContent = copied
					? "コピーしました。"
					: "コピーできませんでした。結果を選択して手動でコピーしてください。";
			}
		});
	}

	separator.addEventListener("change", updateCombinedResult);

	input.addEventListener("input", () => {
		input.setCustomValidity("");
		updateResults("", "");
	});

	form.addEventListener("submit", (event) => {
		event.preventDefault();

		if (!input.value.trim()) {
			input.setCustomValidity("住所を入力してください。");
			input.reportValidity();
			return;
		}

		const [area, number] = splitAddress(input.value);
		updateResults(area, number);
	});
})();
