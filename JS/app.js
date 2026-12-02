(() => {
	"use strict";

	const form = document.getElementById("addressForm");
	const input = document.getElementById("getAddress");
	const splitMode = document.getElementById("splitMode");
	const resultGroups = {
		detailed: document.getElementById("detailedResults"),
		compact: document.getElementById("compactResults"),
	};
	const separator = document.getElementById("separator");
	const combinedResult = document.getElementById("combinedResult");
	const copyStatus = document.getElementById("copyStatus");
	const copyButtons = document.querySelectorAll("[data-copy-target]");
	const delimiters = { space: " ", comma: ",", tab: "\t" };
	const prefecturePattern = /^(?:北海道|東京都|京都府|大阪府|(?:青森|岩手|宮城|秋田|山形|福島|茨城|栃木|群馬|埼玉|千葉|神奈川|新潟|富山|石川|福井|山梨|長野|岐阜|静岡|愛知|三重|滋賀|兵庫|奈良|和歌山|鳥取|島根|岡山|広島|山口|徳島|香川|愛媛|高知|福岡|佐賀|長崎|熊本|大分|宮崎|鹿児島|沖縄)県)/u;
	const designatedCities = new Set([
		"札幌市", "仙台市", "さいたま市", "千葉市", "横浜市", "川崎市", "相模原市", "新潟市",
		"静岡市", "浜松市", "名古屋市", "京都市", "大阪市", "堺市", "神戸市", "岡山市",
		"広島市", "北九州市", "福岡市", "熊本市",
	]);
	const tokyoWardPattern = /^(?:千代田|中央|港|新宿|文京|台東|墨田|江東|品川|目黒|大田|世田谷|渋谷|中野|杉並|豊島|北|荒川|板橋|練馬|足立|葛飾|江戸川)区/u;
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

			return [address.slice(0, match.index).trimEnd(), number, remainder];
		}

		return [address, "", ""];
	}

	function splitArea(area) {
		const prefecture = area.match(prefecturePattern)?.[0] ?? "";
		const localArea = area.slice(prefecture.length).trimStart();
		const ward = !prefecture || prefecture === "東京都" ? localArea.match(tokyoWardPattern)?.[0] : undefined;
		const islandTown = prefecture === "東京都"
			? localArea.match(/^(?:大島町|利島村|新島村|神津島村|三宅村|御蔵島村|八丈町|青ヶ島村|小笠原村)/u)?.[0]
			: undefined;
		const city = localArea.match(/^(?:大和郡山|郡山|蒲郡|小郡|[^\s郡]+?)市+(?![市郡])/u)?.[0];
		const countyTown = localArea.match(/^[^\s郡]+郡[ \u3000]*[^\s]+?[町村]+/u)?.[0];
		let municipality = ward ?? islandTown ?? city ?? countyTown ?? "";
		let town = localArea.slice(municipality.length).trimStart();

		if (designatedCities.has(city) && municipality === city) {
			const cityWard = town.match(/^[^\s]+?区/u)?.[0];
			if (cityWard) {
				municipality += cityWard;
				town = town.slice(cityWard.length).trimStart();
			}
		}

		return [prefecture, municipality, town];
	}

	function quoteCsvField(value) {
		return /[",\r\n]/u.test(value) ? '"' + value.replaceAll('"', '""') + '"' : value;
	}

	function updateCombinedResult() {
		const group = resultGroups[splitMode.value];
		const values = Array.from(group.querySelectorAll("output"), (field) => field.textContent);
		const hasValues = values.some(Boolean);
		const keepColumns = splitMode.value === "detailed" && separator.value !== "space";
		const fields = hasValues && keepColumns ? values : values.filter(Boolean);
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

	function updateResults(area, number, remainder) {
		const values = {
			detailed: [...splitArea(area), number, remainder.trimStart()],
			compact: [area, number + remainder],
		};

		for (const [mode, group] of Object.entries(resultGroups)) {
			group.querySelectorAll("output").forEach((field, index) => {
				field.textContent = values[mode][index];
			});
		}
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

	splitMode.addEventListener("change", () => {
		for (const [mode, group] of Object.entries(resultGroups)) {
			group.hidden = mode !== splitMode.value;
		}

		updateCombinedResult();
	});

	separator.addEventListener("change", updateCombinedResult);

	input.addEventListener("input", () => {
		input.setCustomValidity("");
		updateResults("", "", "");
	});

	form.addEventListener("submit", (event) => {
		event.preventDefault();

		if (!input.value.trim()) {
			input.setCustomValidity("住所を入力してください。");
			input.reportValidity();
			return;
		}

		updateResults(...splitAddress(input.value));
	});
})();
