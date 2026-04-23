import React, { useMemo, useState } from "react";

const STORAGE_KEY = "foam_trailer_loader_v31";

const DEFAULT_SKUS = [
  { id: 1, name: "4in block", sku: "FB-4", length: 48, width: 24, height: 4, weight: 1, notes: "", color: "#D97706" },
  { id: 2, name: "5in block", sku: "FB-5", length: 48, width: 24, height: 5, weight: 1, notes: "", color: "#0F766E" },
  { id: 3, name: "6in block", sku: "FB-6", length: 48, width: 24, height: 6, weight: 1, notes: "", color: "#2563EB" },
  { id: 4, name: "7in block", sku: "FB-7", length: 48, width: 24, height: 7, weight: 1, notes: "", color: "#7C3AED" },
  { id: 5, name: "8in block", sku: "FB-8", length: 48, width: 24, height: 8, weight: 1, notes: "", color: "#DC2626" },
  { id: 6, name: "9in block", sku: "FB-9", length: 48, width: 24, height: 9, weight: 1, notes: "", color: "#059669" },
  { id: 7, name: "10in block", sku: "FB-10", length: 48, width: 24, height: 10, weight: 1, notes: "", color: "#9333EA" },
  { id: 8, name: "11in block", sku: "FB-11", length: 48, width: 24, height: 11, weight: 1, notes: "", color: "#0891B2" },
  { id: 9, name: "12in block", sku: "FB-12", length: 48, width: 24, height: 12, weight: 1, notes: "", color: "#CA8A04" },
  { id: 10, name: "13in block", sku: "FB-13", length: 48, width: 24, height: 13, weight: 1, notes: "", color: "#4F46E5" },
];

const TRAILER_TYPES = {
  "53ft Standard": { length: 636, width: 98, height: 108, maxWeight: 44000 },
  "48ft Standard": { length: 576, width: 98, height: 108, maxWeight: 44000 },
  "40ft Container": { length: 480, width: 90, height: 102, maxWeight: 55000 },
  "20ft Container": { length: 240, width: 90, height: 86, maxWeight: 44000 },
  "28ft Pup": { length: 336, width: 98, height: 108, maxWeight: 28000 },
};

const COLORS = [
  "#D97706", "#0F766E", "#2563EB", "#7C3AED",
  "#DC2626", "#059669", "#9333EA", "#0891B2",
  "#CA8A04", "#4F46E5", "#EA580C", "#16A34A",
  "#0284C7", "#BE123C", "#A21CAF", "#4338CA",
];

const btn = (bg, fg, border = bg) => ({
  background: bg,
  color: fg,
  border: `1px solid ${border}`,
  padding: "10px 16px",
  cursor: "pointer",
  fontFamily: "Inter, Arial, sans-serif",
  fontSize: 14,
  fontWeight: 700,
  borderRadius: 10,
});

const card = {
  background: "#FFFFFF",
  border: "1px solid #CBD5E1",
  borderRadius: 14,
  padding: 18,
  boxShadow: "0 2px 10px rgba(15,23,42,0.04)",
};

const inp = {
  background: "#FFFFFF",
  border: "1px solid #CBD5E1",
  color: "#0F172A",
  padding: "10px 12px",
  fontFamily: "Inter, Arial, sans-serif",
  fontSize: 15,
  borderRadius: 10,
  boxSizing: "border-box",
  width: "100%",
};

function sortByHeight(list) {
  return [...list].sort((a, b) =>
    a.height !== b.height ? a.height - b.height : a.name.localeCompare(b.name)
  );
}

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length) {
        return sortByHeight(
          arr.map((s, i) => ({
            id: s.id ?? Date.now() + i,
            name: s.name ?? "SKU",
            sku: s.sku ?? "SKU",
            length: +s.length || 0,
            width: +s.width || 0,
            height: +s.height || 0,
            weight: +s.weight || 0,
            notes: s.notes || "",
            color: s.color || COLORS[i % COLORS.length],
          }))
        );
      }
    }
  } catch (_) {}
  return DEFAULT_SKUS;
}

function toCSV(skus) {
  return [
    "name,sku,length,width,height,weight,notes",
    ...skus.map((s) =>
      [s.name, s.sku, s.length, s.width, s.height, s.weight, (s.notes || "").replace(/,/g, ";")].join(",")
    ),
  ].join("\n");
}

function fromCSV(text, offset) {
  const result = [];
  text.trim().split("\n").forEach((line, i) => {
    if (line.toLowerCase().startsWith("name")) return;
    const p = line.split(",").map((x) => x.trim());
    if (p.length < 6) return;
    const [name, sku, length, width, height, weight, ...notes] = p;
    if (!name || isNaN(+length) || isNaN(+width) || isNaN(+height) || isNaN(+weight)) return;
    result.push({
      id: Date.now() + offset + i,
      name,
      sku: sku || name,
      length: +length,
      width: +width,
      height: +height,
      weight: +weight,
      notes: notes.join(",") || "",
      color: COLORS[(offset + i) % COLORS.length],
    });
  });
  return result;
}

function cloneDemand(demand) {
  return demand.map((d) => ({ ...d }));
}

function sortDemandPriority(demand, variant = 0) {
  const mode = variant % 4;
  return [...demand].sort((a, b) => {
    if (b.originalQty !== a.originalQty) return b.originalQty - a.originalQty;
    if (b.remaining !== a.remaining) return b.remaining - a.remaining;

    if (mode === 0) {
      if (b.sku.width !== a.sku.width) return b.sku.width - a.sku.width;
      if (a.sku.height !== b.sku.height) return a.sku.height - b.sku.height;
    } else if (mode === 1) {
      if (a.sku.height !== b.sku.height) return a.sku.height - b.sku.height;
      if (b.sku.width !== a.sku.width) return b.sku.width - a.sku.width;
    } else if (mode === 2) {
      if (b.sku.length !== a.sku.length) return b.sku.length - a.sku.length;
      if (b.sku.width !== a.sku.width) return b.sku.width - a.sku.width;
    } else {
      if (b.sku.width !== a.sku.width) return b.sku.width - a.sku.width;
      if (b.sku.length !== a.sku.length) return b.sku.length - a.sku.length;
    }

    return a.sku.name.localeCompare(b.sku.name);
  });
}

function buildDemand(cart, skus, dims) {
  return cart
    .map((c) => {
      const sku = skus.find((s) => s.id === c.skuId);
      if (!sku) return null;
      if (sku.length > dims.length || sku.width > dims.width || sku.height > dims.height) return null;
      return {
        skuId: sku.id,
        sku,
        originalQty: c.qty,
        remaining: c.qty,
      };
    })
    .filter(Boolean);
}

function exactFillHeight(targetH, candidates, maxWeightBudget) {
  const opts = candidates
    .filter((d) => d.remaining > 0 && d.sku.height <= targetH)
    .map((d) => ({
      demand: d,
      maxCount: Math.min(d.remaining, Math.floor(targetH / d.sku.height)),
    }))
    .filter((x) => x.maxCount > 0);

  if (!opts.length) return null;

  let best = { totalH: 0, totalWeight: 0, picks: [] };
  let iterations = 0;
  const LIMIT = 10000;

  function dfs(idx, remainH, usedWeight, picks) {
    iterations++;
    if (iterations > LIMIT) return;

    const currentH = targetH - remainH;
    if (currentH > best.totalH || (currentH === best.totalH && picks.length < best.picks.length)) {
      best = { totalH: currentH, totalWeight: usedWeight, picks: picks.map((p) => ({ ...p })) };
    }
    if (remainH === 0 || idx >= opts.length) return;

    const opt = opts[idx];
    const maxTake = Math.min(opt.maxCount, Math.floor(remainH / opt.demand.sku.height));

    for (let take = maxTake; take >= 0; take--) {
      const addWeight = take * opt.demand.sku.weight;
      if (usedWeight + addWeight > maxWeightBudget) continue;
      if (take > 0) picks.push({ demand: opt.demand, count: take });
      dfs(idx + 1, remainH - take * opt.demand.sku.height, usedWeight + addWeight, picks);
      if (take > 0) picks.pop();
      if (best.totalH === targetH) return;
    }
  }

  dfs(0, targetH, 0, []);
  return best.totalH > 0 ? best : null;
}

function buildColumn(baseDemand, pool, dims, usedWeightSoFar, preferredSkuId = null) {
  const baseSku = baseDemand.sku;
  const maxBase = Math.min(baseDemand.remaining, Math.floor(dims.height / baseSku.height));
  if (maxBase <= 0) return null;

  let best = null;

  for (let baseCount = maxBase; baseCount >= 1; baseCount--) {
    const tempPool = pool;
    const baseHeight = baseCount * baseSku.height;
    const baseWeight = baseCount * baseSku.weight;
    if (usedWeightSoFar + baseWeight > dims.maxWeight) continue;

    baseDemand.remaining -= baseCount;

    const layers = [{
      skuId: baseSku.id,
      skuName: baseSku.name,
      skuCode: baseSku.sku,
      color: baseSku.color,
      unitHeight: baseSku.height,
      count: baseCount,
    }];

    let totalHeight = baseHeight;
    let totalWeight = baseWeight;
    const remainH = dims.height - totalHeight;
    const budget = dims.maxWeight - usedWeightSoFar - totalWeight;

    if (remainH > 0) {
      let fillPool = tempPool;
      if (preferredSkuId) {
        const pref = tempPool.filter((d) => d.skuId === preferredSkuId && d.remaining > 0);
        if (pref.length) fillPool = pref;
      }

      let fill = exactFillHeight(remainH, fillPool, budget);
      if ((!fill || !fill.picks.length) && preferredSkuId) {
        fill = exactFillHeight(remainH, tempPool, budget);
      }

      if (fill && fill.picks.length) {
        fill.picks.forEach((pick) => {
          pick.demand.remaining -= pick.count;
          layers.push({
            skuId: pick.demand.sku.id,
            skuName: pick.demand.sku.name,
            skuCode: pick.demand.sku.sku,
            color: pick.demand.sku.color,
            unitHeight: pick.demand.sku.height,
            count: pick.count,
          });
          totalHeight += pick.count * pick.demand.sku.height;
          totalWeight += pick.count * pick.demand.sku.weight;
        });
      }
    }

    const waste = dims.height - totalHeight;
    const mixedPenalty = layers.length > 1 ? 20 : 0;
    const preferredBonus = preferredSkuId && layers.some((l) => l.skuId === preferredSkuId) ? 100 : 0;
    const score = totalHeight * 1000 - waste * 200 - mixedPenalty + preferredBonus;

    if (!best || score > best.score) {
      best = {
        score,
        totalHeight,
        totalWeight,
        layers: layers.map((l) => ({ ...l })),
        remainingSnapshot: cloneDemand(tempPool),
      };
    }

    pool.forEach((d, i) => { d.remaining = tempPool[i].remaining; });
    baseDemand.remaining += baseCount;
  }

  if (!best) return null;

  pool.forEach((d, i) => { d.remaining = best.remainingSnapshot[i].remaining; });

  return {
    colWidth: baseSku.width,
    skuId: best.layers[0].skuId,
    skuName: best.layers[0].skuName,
    skuCode: best.layers[0].skuCode,
    color: best.layers[0].color,
    unitHeight: best.layers[0].unitHeight,
    totalHeight: best.totalHeight,
    totalWeight: best.totalWeight,
    stackCount: best.layers.reduce((s, l) => s + l.count, 0),
    layers: best.layers,
    mixed: best.layers.length > 1,
  };
}

function buildRow(demand, dims, curX, trailerUsedWeight, variant, preferredSkuId = null) {
  const ordered = sortDemandPriority(
    demand.filter(
      (d) =>
        d.remaining > 0 &&
        d.sku.length <= dims.length - curX &&
        d.sku.width <= dims.width &&
        d.sku.height <= dims.height
    ),
    variant
  );

  if (!ordered.length) return null;

  let dominant = preferredSkuId ? ordered.find((d) => d.skuId === preferredSkuId) : null;
  if (!dominant) dominant = ordered[0];
  if (!dominant) return null;

  const rowLength = dominant.sku.length;
  const working = cloneDemand(
    sortDemandPriority(
      demand.filter((d) => d.remaining > 0 && d.sku.length === rowLength && d.sku.width <= dims.width),
      variant
    )
  );

  const row = {
    posFromFront: curX,
    rowLength,
    rowWidthUsed: 0,
    columns: [],
    totalUnits: 0,
    totalWeight: 0,
  };

  let widthLeft = dims.width;
  let posY = 0;

  while (widthLeft > 0) {
    let candidates = sortDemandPriority(working.filter((d) => d.remaining > 0 && d.sku.width <= widthLeft), variant);

    if (preferredSkuId && candidates.some((d) => d.skuId === preferredSkuId)) {
      candidates = [
        ...candidates.filter((d) => d.skuId === preferredSkuId),
        ...candidates.filter((d) => d.skuId !== preferredSkuId),
      ];
    }

    if (!candidates.length) break;

    let placed = false;

    for (const candidate of candidates) {
      const footprintPool = sortDemandPriority(
        working.filter((d) => d.remaining > 0 && d.sku.length === candidate.sku.length && d.sku.width === candidate.sku.width),
        variant
      );

      const col = buildColumn(candidate, footprintPool, dims, trailerUsedWeight + row.totalWeight, preferredSkuId);
      if (!col) continue;

      row.columns.push({
        ...col,
        posY,
        label: col.layers.map((l) => `${l.unitHeight}"`).join(" + "),
      });

      row.rowWidthUsed += col.colWidth;
      row.totalUnits += col.stackCount;
      row.totalWeight += col.totalWeight;
      posY += col.colWidth;
      widthLeft -= col.colWidth;
      placed = true;
      break;
    }

    if (!placed) break;
  }

  if (!row.columns.length) return null;

  const workingById = new Map(working.map((d) => [d.skuId, d.remaining]));
  const mergedDemand = cloneDemand(demand).map((d) => ({
    ...d,
    remaining: workingById.has(d.skuId) ? workingById.get(d.skuId) : d.remaining,
  }));

  return { row, updatedDemand: mergedDemand };
}

function buildTrailerStats(rows, dims) {
  const usedLength = rows.reduce((s, r) => s + r.rowLength, 0);
  const usedFloorArea = rows.reduce((s, r) => s + r.rowLength * r.rowWidthUsed, 0);
  const usedWeight = rows.reduce((s, r) => s + r.totalWeight, 0);
  const totalStacks = rows.reduce((s, r) => s + r.columns.length, 0);
  const totalUnits = rows.reduce((s, r) => s + r.totalUnits, 0);
  const mixedStacks = rows.reduce((s, r) => s + r.columns.filter((c) => c.mixed).length, 0);

  const skuBreakdown = {};
  const stackPatterns = {};

  rows.forEach((row) =>
    row.columns.forEach((col) => {
      col.layers.forEach((layer) => {
        if (!skuBreakdown[layer.skuId]) {
          skuBreakdown[layer.skuId] = {
            skuId: layer.skuId,
            name: layer.skuName,
            sku: layer.skuCode,
            color: layer.color,
            pieces: 0,
          };
        }
        skuBreakdown[layer.skuId].pieces += layer.count;
      });

      const key = col.layers.map((l) => `${l.unitHeight}"-${l.count}`).join("|");
      if (!stackPatterns[key]) {
        stackPatterns[key] = {
          key,
          stacks: 0,
          lines: col.layers.map((l) => `${l.unitHeight}" - ${l.count}`),
        };
      }
      stackPatterns[key].stacks += 1;
    })
  );

  return {
    rows,
    usedLength,
    usedFloorArea,
    usedWeight,
    totalStacks,
    totalUnits,
    mixedStacks,
    skuBreakdown,
    stackPatterns: Object.values(stackPatterns),
  };
}

function getFullTrailerThreshold(sku, dims) {
  const cols = Math.floor(dims.width / sku.width);
  const rows = Math.floor(dims.length / sku.length);
  const fullSingleSizeStacks = cols * rows;
  const stackHeightCount = Math.max(1, Math.floor(dims.height / sku.height));
  return fullSingleSizeStacks * stackHeightCount;
}

function calcLoading(cart, skus, dims, variant = 0) {
  if (!cart.length) {
    return {
      trailers: [],
      warnings: [],
      totalWeight: 0,
      utilization: 0,
      totalUnits: 0,
      totalStacks: 0,
      mixedStacks: 0,
    };
  }

  let demand = buildDemand(cart, skus, dims);
  const warnings = [];
  const floorArea = dims.length * dims.width;
  const trailers = [];

  while (demand.some((d) => d.remaining > 0)) {
    demand = sortDemandPriority(demand, variant);

    const highLead = demand.find((d) => d.remaining > 0 && d.remaining >= getFullTrailerThreshold(d.sku, dims));
    const preferredSkuId = highLead ? highLead.skuId : (demand.find((d) => d.remaining > 0)?.skuId ?? null);

    const rows = [];
    let curX = 0;
    let usedWeight = 0;
    let progress = true;

    while (progress && curX < dims.length) {
      progress = false;

      let best = buildRow(demand, dims, curX, usedWeight, variant, preferredSkuId);
      if (!best) best = buildRow(demand, dims, curX, usedWeight, variant, null);
      if (!best) break;

      rows.push(best.row);
      demand = best.updatedDemand;
      curX += best.row.rowLength;
      usedWeight += best.row.totalWeight;
      progress = true;
    }

    if (!rows.length) {
      const stuck = demand.find((d) => d.remaining > 0);
      if (stuck) warnings.push(`Could not place remaining ${stuck.sku.name}.`);
      break;
    }

    trailers.push(buildTrailerStats(rows, dims));
  }

  const totalWeight = cart.reduce((s, c) => {
    const sku = skus.find((x) => x.id === c.skuId);
    return s + (sku ? c.qty * sku.weight : 0);
  }, 0);

  const totalUnits = cart.reduce((s, c) => s + c.qty, 0);
  const totalStacks = trailers.reduce((s, t) => s + t.totalStacks, 0);
  const mixedStacks = trailers.reduce((s, t) => s + t.mixedStacks, 0);

  const utilization = trailers.length
    ? trailers.reduce((s, t) => s + t.usedFloorArea / floorArea, 0) / trailers.length
    : 0;

  trailers.forEach((t, i) => {
    if (t.usedWeight / dims.maxWeight > 0.95) warnings.push(`Trailer ${i + 1} is near weight limit.`);
    if (t.rows.some((r) => r.columns.some((c) => c.totalHeight < dims.height))) {
      warnings.push(`Trailer ${i + 1} has stacks below full trailer height.`);
    }
  });

  return { trailers, warnings, totalWeight, utilization, totalUnits, totalStacks, mixedStacks };
}

function buildPackingList(trailer) {
  return {
    pieces: Object.values(trailer.skuBreakdown).sort((a, b) => a.name.localeCompare(b.name)),
    stacks: [...trailer.stackPatterns].sort((a, b) => b.stacks - a.stacks),
  };
}

function getStackPrintLines(col) {
  if (Array.isArray(col.layers) && col.layers.length) {
    return col.layers.map((layer) => `${layer.unitHeight}"-${layer.count}`);
  }
  if (col.unitHeight && col.stackCount) return [`${col.unitHeight}"-${col.stackCount}`];
  if (col.label) return [String(col.label)];
  return [""];
}

function buildPrintSvg(trailer, dims) {
  const BASE_SC = 1.9;
  const M = 20;
  const MAX_PRINT_WIDTH = 1050;

  const rawPxL = dims.length * BASE_SC;
  const rawSvgW = rawPxL + M * 2 + 78;
  const fitScale = rawSvgW > MAX_PRINT_WIDTH ? MAX_PRINT_WIDTH / rawSvgW : 1;

  const SC = BASE_SC * fitScale;
  const pxL = dims.length * SC;
  const pxW = dims.width * SC;
  const svgW = pxL + M * 2 + 78;
  const svgH = pxW + M * 2 + 64;

  const rects = [];
  (trailer.rows || []).forEach((row, ri) =>
    row.columns.forEach((col, ci) => {
      rects.push({
        key: `${ri}-${ci}`,
        x: M + row.posFromFront * SC,
        y: M + col.posY * SC,
        w: row.rowLength * SC,
        h: col.colWidth * SC,
        lines: getStackPrintLines(col),
      });
    })
  );

  const renderLines = (r) => {
    const lines = r.lines.filter(Boolean);
    if (!lines.length) return "";
    const lineCount = lines.length;

    const baseSize = Math.max(
      9,
      Math.min(18, r.h / (lineCount + 0.4), r.w / 6.3)
    );

    const lineGap = baseSize + 2;
    const startY = r.y + r.h / 2 - ((lineCount - 1) * lineGap) / 2;

    return lines
      .map(
        (line, i) => `
          <text
            x="${r.x + r.w / 2}"
            y="${startY + i * lineGap}"
            text-anchor="middle"
            dominant-baseline="middle"
            font-size="${baseSize}"
            font-weight="700"
            fill="#111827"
          >${line}</text>
        `
      )
      .join("");
  };

  return `
  <svg
    width="${svgW}"
    height="${svgH}"
    viewBox="0 0 ${svgW} ${svgH}"
    xmlns="http://www.w3.org/2000/svg"
    style="font-family: Arial, sans-serif; display:block;"
  >
    <rect x="${M}" y="${M}" width="${pxL}" height="${pxW}" fill="#ffffff" stroke="#475569" stroke-width="2.5" rx="4"/>

    ${rects
      .map(
        (r) => `
        <g>
          <rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="#ffffff" stroke="#334155" stroke-width="1.8" rx="2"/>
          ${renderLines(r)}
        </g>
      `
      )
      .join("")}

    ${(trailer.rows || [])
      .map(
        (row, ri) => `
        <text
          x="${M + row.posFromFront * SC + row.rowLength * SC / 2}"
          y="${M - 4}"
          text-anchor="middle"
          font-size="13"
          font-weight="700"
          fill="#475569"
        >R${ri + 1}</text>
      `
      )
      .join("")}

    <text x="${M}" y="${M + pxW + 26}" font-size="15" font-weight="700" fill="#475569">REAR</text>
    <text x="${M + pxL + 8}" y="${M + pxW / 2 + 5}" font-size="14" font-weight="700" fill="#D97706">FRONT</text>
    <text x="${M + pxL / 2}" y="${M + pxW + 26}" text-anchor="middle" font-size="14" fill="#64748B">${dims.length}"L × ${dims.width}"W</text>
  </svg>`;
}

function printPackingSlip(trailer, dims, trailerType, trailerNumber, packList) {
  const win = window.open("", "_blank", "width=1600,height=1100");
  if (!win) return;

  const piecesHtml = packList.pieces
    .map(
      (item) => `
      <tr>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;font-weight:700;">
          <span style="display:inline-block;width:10px;height:10px;background:${item.color};border-radius:2px;margin-right:8px;"></span>
          ${item.name}
        </td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:center;">${item.pieces}</td>
      </tr>
    `
    )
    .join("");

  const stackHtml = packList.stacks
    .map(
      (s) => `
      <tr>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:center;font-weight:700;">${s.stacks}</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;">${s.lines.join(" · ")}</td>
      </tr>
    `
    )
    .join("");

  win.document.write(`
    <html>
      <head>
        <title>Packing Slip - Trailer ${trailerNumber}</title>
        <style>
          @page { size: landscape; margin: 0.22in; }
          body { font-family: Arial, sans-serif; color: #0f172a; margin: 0; padding: 0; }
          .page { padding: 10px 12px; }
          h1 { margin: 0 0 4px 0; font-size: 24px; }
          h2 { margin: 0 0 8px 0; font-size: 15px; color: #475569; }
          .box { border: 1px solid #cbd5e1; border-radius: 12px; padding: 9px; margin-bottom: 9px; }
          table { width: 100%; border-collapse: collapse; font-size: 13px; }
          .note { font-size: 11px; color: #64748b; margin-bottom: 6px; }
          .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; }
        </style>
      </head>
      <body>
        <div class="page">
          <h1>Trailer ${trailerNumber} Packing Slip</h1>
          <h2>${trailerType}</h2>

          <div class="box" style="overflow:hidden;">
            <div style="font-weight:700;margin-bottom:6px;">TRAILER LAYOUT</div>
            <div class="note">Layout scaled to fit fully on one page.</div>
            <div style="width:100%;overflow:hidden;">
              ${buildPrintSvg(trailer, dims)}
            </div>
          </div>

          <div class="grid">
            <div class="box">
              <div style="font-weight:700;margin-bottom:8px;">PIECES</div>
              <table>
                <thead>
                  <tr>
                    <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:left;background:#f8fafc;">Item</th>
                    <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:center;background:#f8fafc;">Pieces</th>
                  </tr>
                </thead>
                <tbody>${piecesHtml}</tbody>
              </table>
            </div>

            <div class="box">
              <div style="font-weight:700;margin-bottom:8px;">STACK BREAKDOWN</div>
              <table>
                <thead>
                  <tr>
                    <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:center;background:#f8fafc;">Stacks</th>
                    <th style="padding:8px 10px;border:1px solid #cbd5e1;text-align:left;background:#f8fafc;">Sizes in stack</th>
                  </tr>
                </thead>
                <tbody>${stackHtml}</tbody>
              </table>
            </div>
          </div>
        </div>
        <script>
          window.onload = function() {
            setTimeout(function() { window.print(); }, 250);
          };
        </script>
      </body>
    </html>
  `);
  win.document.close();
}

function TopView({ trailer, trailerDims }) {
  const SC = 0.52;
  const W = 10;
  const PAD = 64;
  const pxL = trailerDims.length * SC;
  const pxW = trailerDims.width * SC;
  const svgW = pxL + W * 2 + PAD;
  const svgH = pxW + W * 2 + 40;

  const rects = [];
  (trailer.rows || []).forEach((row, ri) =>
    row.columns.forEach((col, ci) =>
      rects.push({
        key: `${ri}-${ci}`,
        x: W + row.posFromFront * SC,
        y: W + col.posY * SC,
        w: row.rowLength * SC,
        h: col.colWidth * SC,
        col,
      })
    )
  );

  const usedX = W + (trailer.usedLength || 0) * SC;
  const emptyW = pxL - (trailer.usedLength || 0) * SC;

  return (
    <div style={{ position: "relative", overflowX: "auto" }}>
      <svg width={svgW} height={svgH} style={{ display: "block", fontFamily: "Inter, Arial, sans-serif" }}>
        <defs>
          <pattern id="ep" width={10} height={10} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1={0} y1={0} x2={0} y2={10} stroke="#CBD5E1" strokeWidth={2} />
          </pattern>
        </defs>

        <rect x={W} y={W} width={pxL} height={pxW} fill="#F8FAFC" stroke="#94A3B8" strokeWidth={2} rx={3} />
        {emptyW > 2 && <rect x={usedX} y={W} width={emptyW} height={pxW} fill="url(#ep)" />}

        {(trailer.rows || []).map((row, ri) => (
          <line
            key={ri}
            x1={W + row.posFromFront * SC}
            y1={W}
            x2={W + row.posFromFront * SC}
            y2={W + pxW}
            stroke="#CBD5E1"
            strokeWidth={1}
            strokeDasharray="4,3"
          />
        ))}

        {rects.map((r) => (
          <g key={r.key}>
            <rect
              x={r.x}
              y={r.y}
              width={r.w}
              height={r.h}
              fill={r.col.color + "55"}
              stroke={r.col.color}
              strokeWidth={1.5}
              rx={2}
            />
            {r.w > 22 && r.h > 16 && (
              <text
                x={r.x + r.w / 2}
                y={r.y + r.h / 2 + 4}
                textAnchor="middle"
                fill={r.col.color}
                fontSize={Math.min(11, r.w / 3, r.h / 2.2)}
                fontWeight="800"
              >
                {r.col.mixed ? "MIX" : `${r.col.unitHeight}"`}
              </text>
            )}
          </g>
        ))}

        {(trailer.rows || []).map((row, ri) => (
          <text
            key={ri}
            x={W + row.posFromFront * SC + row.rowLength * SC / 2}
            y={W - 3}
            textAnchor="middle"
            fill="#64748B"
            fontSize={9}
            fontWeight="700"
          >
            R{ri + 1}
          </text>
        ))}

        <rect x={W} y={W} width={pxL} height={pxW} fill="none" stroke="#475569" strokeWidth={2} rx={3} />
        <rect x={W - 7} y={W} width={7} height={pxW} fill="#F1F5F9" stroke="#D97706" strokeWidth={1.5} />
        <polygon
          points={`${W + pxL + 7},${W + pxW / 2 - 7} ${W + pxL + 22},${W + pxW / 2} ${W + pxL + 7},${W + pxW / 2 + 7}`}
          fill="#D97706"
          opacity={0.9}
        />
        <text x={W + pxL + 26} y={W + pxW / 2 + 5} fill="#D97706" fontSize={10} fontWeight="800">
          FRONT
        </text>
        <text x={W + 3} y={W + pxW + 22} fill="#64748B" fontSize={10} fontWeight="700">
          REAR
        </text>
        <text x={W + pxL / 2} y={W + pxW + 22} textAnchor="middle" fill="#94A3B8" fontSize={10}>
          {trailerDims.length}"L × {trailerDims.width}"W
        </text>
      </svg>
    </div>
  );
}

function ManualTrailerEditor({ trailer, trailerIndex, skuLib, onApply, onClose }) {
  const [rows, setRows] = useState(() =>
    (trailer.rows || []).map((row) => ({
      skuId: row.columns?.[0]?.layers?.[0]?.skuId || row.columns?.[0]?.skuId || skuLib[0]?.id,
      length: row.rowLength,
      columns: row.columns.map((col) => ({
        width: col.colWidth,
        layers: col.layers.map((l) => ({ skuId: l.skuId, count: l.count })),
      })),
    }))
  );

  const addRow = () => {
    const sku = skuLib[0];
    if (!sku) return;
    setRows((p) => [
      ...p,
      {
        skuId: sku.id,
        length: sku.length,
        columns: [{ width: sku.width, layers: [{ skuId: sku.id, count: 1 }] }],
      },
    ]);
  };

  const removeRow = (ri) => setRows((p) => p.filter((_, i) => i !== ri));

  const addColumn = (ri) => {
    const baseSku = skuLib.find((s) => s.id === rows[ri].skuId) || skuLib[0];
    if (!baseSku) return;
    setRows((p) =>
      p.map((r, i) =>
        i !== ri ? r : {
          ...r,
          columns: [...r.columns, { width: baseSku.width, layers: [{ skuId: baseSku.id, count: 1 }] }],
        }
      )
    );
  };

  const removeColumn = (ri, ci) => {
    setRows((p) =>
      p.map((r, i) => i !== ri ? r : { ...r, columns: r.columns.filter((_, j) => j !== ci) })
    );
  };

  const addLayer = (ri, ci) => {
    const sku = skuLib[0];
    if (!sku) return;
    setRows((p) =>
      p.map((r, i) =>
        i !== ri ? r : {
          ...r,
          columns: r.columns.map((c, j) =>
            j !== ci ? c : { ...c, layers: [...c.layers, { skuId: sku.id, count: 1 }] }
          ),
        }
      )
    );
  };

  const removeLayer = (ri, ci, li) => {
    setRows((p) =>
      p.map((r, i) =>
        i !== ri ? r : {
          ...r,
          columns: r.columns.map((c, j) =>
            j !== ci ? c : { ...c, layers: c.layers.filter((_, k) => k !== li) }
          ),
        }
      )
    );
  };

  const updateRowSku = (ri, val) => {
    const sku = skuLib.find((s) => s.id === +val);
    if (!sku) return;
    setRows((p) =>
      p.map((r, i) =>
        i !== ri ? r : {
          ...r,
          skuId: sku.id,
          length: sku.length,
          columns: r.columns.map((c) => ({ ...c, width: sku.width })),
        }
      )
    );
  };

  const updateLayerSku = (ri, ci, li, val) => {
    setRows((p) =>
      p.map((r, i) =>
        i !== ri ? r : {
          ...r,
          columns: r.columns.map((c, j) =>
            j !== ci ? c : {
              ...c,
              layers: c.layers.map((l, k) => (k !== li ? l : { ...l, skuId: +val })),
            }
          ),
        }
      )
    );
  };

  const updateLayerCount = (ri, ci, li, val) => {
    const count = Math.max(0, parseInt(val, 10) || 0);
    setRows((p) =>
      p.map((r, i) =>
        i !== ri ? r : {
          ...r,
          columns: r.columns.map((c, j) =>
            j !== ci ? c : {
              ...c,
              layers: c.layers.map((l, k) => (k !== li ? l : { ...l, count })),
            }
          ),
        }
      )
    );
  };

  const moveRow = (ri, dir) => {
    const ni = ri + dir;
    if (ni < 0 || ni >= rows.length) return;
    const copy = [...rows];
    const temp = copy[ri];
    copy[ri] = copy[ni];
    copy[ni] = temp;
    setRows(copy);
  };

  const apply = () => {
    const rebuiltRows = [];
    let posFromFront = 0;

    rows.forEach((row) => {
      const baseSku = skuLib.find((s) => s.id === row.skuId);
      if (!baseSku || !row.columns.length) return;

      let posY = 0;
      const cols = row.columns
        .map((col) => {
          const layers = col.layers
            .map((l) => {
              const sku = skuLib.find((s) => s.id === l.skuId);
              if (!sku || l.count <= 0) return null;
              return {
                skuId: sku.id,
                skuName: sku.name,
                skuCode: sku.sku,
                color: sku.color,
                unitHeight: sku.height,
                count: l.count,
              };
            })
            .filter(Boolean);

          if (!layers.length) return null;

          const totalHeight = layers.reduce((s, l) => s + l.unitHeight * l.count, 0);
          const totalWeight = layers.reduce((s, l) => {
            const sku = skuLib.find((x) => x.id === l.skuId);
            return s + (sku ? sku.weight * l.count : 0);
          }, 0);
          const stackCount = layers.reduce((s, l) => s + l.count, 0);

          const built = {
            posY,
            colWidth: col.width || baseSku.width,
            skuId: layers[0].skuId,
            skuName: layers[0].skuName,
            skuCode: layers[0].skuCode,
            color: layers[0].color,
            unitHeight: layers[0].unitHeight,
            totalHeight,
            totalWeight,
            stackCount,
            layers,
            mixed: layers.length > 1,
            label: layers.map((l) => `${l.unitHeight}"`).join(" + "),
          };
          posY += built.colWidth;
          return built;
        })
        .filter(Boolean);

      if (!cols.length) return;

      rebuiltRows.push({
        posFromFront,
        rowLength: row.length || baseSku.length,
        rowWidthUsed: cols.reduce((s, c) => s + c.colWidth, 0),
        columns: cols,
        totalUnits: cols.reduce((s, c) => s + c.stackCount, 0),
        totalWeight: cols.reduce((s, c) => s + c.totalWeight, 0),
      });

      posFromFront += row.length || baseSku.length;
    });

    onApply(trailerIndex, rebuiltRows);
  };

  return (
    <div style={{ ...card, border: "2px solid #BFDBFE", background: "#EFF6FF", marginTop: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
        <div style={{ fontWeight: 800, color: "#1D4ED8" }}>TRAILER {trailerIndex + 1} CUSTOMIZE</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button onClick={addRow} style={btn("#FFFFFF", "#1D4ED8", "#BFDBFE")}>+ ADD ROW</button>
          <button onClick={apply} style={btn("#1D4ED8", "#FFFFFF", "#1D4ED8")}>APPLY</button>
          <button onClick={onClose} style={btn("#FFFFFF", "#475569", "#CBD5E1")}>CLOSE</button>
        </div>
      </div>

      <div style={{ display: "grid", gap: 12 }}>
        {rows.map((row, ri) => (
          <div key={ri} style={{ background: "#FFFFFF", border: "1px solid #CBD5E1", borderRadius: 12, padding: 12 }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 10 }}>
              <strong>Row {ri + 1}</strong>
              <select value={row.skuId} onChange={(e) => updateRowSku(ri, e.target.value)} style={{ ...inp, width: 220, padding: "8px 10px" }}>
                {skuLib.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <button onClick={() => moveRow(ri, -1)} style={btn("#FFFFFF", "#334155", "#CBD5E1")}>↑</button>
              <button onClick={() => moveRow(ri, 1)} style={btn("#FFFFFF", "#334155", "#CBD5E1")}>↓</button>
              <button onClick={() => addColumn(ri)} style={btn("#ECFDF5", "#166534", "#A7F3D0")}>+ COL</button>
              <button onClick={() => removeRow(ri)} style={btn("#FEF2F2", "#B91C1C", "#FECACA")}>DEL ROW</button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10 }}>
              {row.columns.map((col, ci) => (
                <div key={ci} style={{ border: "1px solid #E2E8F0", borderRadius: 10, padding: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                    <strong>Col {ci + 1}</strong>
                    <button onClick={() => removeColumn(ri, ci)} style={btn("#FEF2F2", "#B91C1C", "#FECACA")}>DEL</button>
                  </div>

                  {col.layers.map((layer, li) => (
                    <div key={li} style={{ display: "grid", gridTemplateColumns: "1fr 80px 40px", gap: 6, marginBottom: 6 }}>
                      <select value={layer.skuId} onChange={(e) => updateLayerSku(ri, ci, li, e.target.value)} style={{ ...inp, padding: "8px 10px" }}>
                        {skuLib.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                      <input type="number" min={0} value={layer.count} onChange={(e) => updateLayerCount(ri, ci, li, e.target.value)} style={{ ...inp, padding: "8px 10px" }} />
                      <button onClick={() => removeLayer(ri, ci, li)} style={btn("#FEF2F2", "#B91C1C", "#FECACA")}>×</button>
                    </div>
                  ))}

                  <button onClick={() => addLayer(ri, ci)} style={btn("#FFFFFF", "#1D4ED8", "#BFDBFE")}>+ LAYER</button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const [skus, setSkus] = useState(() => loadSaved());
  const [cart, setCart] = useState([]);
  const [trailerType, setTrailerType] = useState("53ft Standard");
  const [tab, setTab] = useState("load");
  const [search, setSearch] = useState("");
  const [copied, setCopied] = useState(false);
  const [pasteMode, setPasteMode] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [pasteErr, setPasteErr] = useState("");
  const [savedPulse, setSavedPulse] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formErr, setFormErr] = useState("");
  const [variant, setVariant] = useState(0);
  const [editorTrailer, setEditorTrailer] = useState(null);
  const [manualRowsByTrailer, setManualRowsByTrailer] = useState({});
  const [form, setForm] = useState({
    name: "",
    sku: "",
    length: "",
    width: "",
    height: "",
    weight: "",
    notes: "",
  });

  const dims = TRAILER_TYPES[trailerType];
  const sortedSkus = useMemo(() => sortByHeight(skus), [skus]);
  const autoResult = useMemo(() => calcLoading(cart, sortedSkus, dims, variant), [cart, sortedSkus, dims, variant]);

  const result = useMemo(() => {
    if (!Object.keys(manualRowsByTrailer).length) return autoResult;

    const trailers = autoResult.trailers.map((t, i) => {
      const manualRows = manualRowsByTrailer[i];
      if (!manualRows) return t;
      return buildTrailerStats(manualRows, dims);
    });

    return {
      ...autoResult,
      trailers,
    };
  }, [autoResult, manualRowsByTrailer, dims]);

  const persist = (newSkus) => {
    const sorted = sortByHeight(newSkus);
    setSkus(sorted);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sorted));
    } catch (_) {}
    setSavedPulse(true);
    setTimeout(() => setSavedPulse(false), 1400);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return !q ? sortedSkus : sortedSkus.filter((s) => s.name.toLowerCase().includes(q) || s.sku.toLowerCase().includes(q));
  }, [sortedSkus, search]);

  const addToCart = (id) =>
    setCart((p) => {
      const found = p.find((x) => x.skuId === id);
      return found
        ? p.map((x) => (x.skuId === id ? { ...x, qty: x.qty + 1 } : x))
        : [...p, { skuId: id, qty: 1 }];
    });

  const updateQty = (id, d) =>
    setCart((p) =>
      p
        .map((x) => (x.skuId === id ? { ...x, qty: Math.max(0, x.qty + d) } : x))
        .filter((x) => x.qty > 0)
    );

  const setQtyDirect = (id, v) => {
    const n = parseInt(v, 10);
    if (v === "" || v === "0") {
      setCart((p) => p.filter((x) => x.skuId !== id));
      return;
    }
    if (!isNaN(n) && n >= 1) {
      setCart((p) => p.map((x) => (x.skuId === id ? { ...x, qty: n } : x)));
    }
  };

  const resetForm = () => {
    setForm({
      name: "",
      sku: "",
      length: "",
      width: "",
      height: "",
      weight: "",
      notes: "",
    });
    setEditId(null);
    setShowForm(false);
    setFormErr("");
  };

  const saveForm = () => {
    if (!form.name.trim()) return setFormErr("Name required.");
    if (!form.sku.trim()) return setFormErr("SKU code required.");
    if (!+form.length || !+form.width || !+form.height || !+form.weight) return setFormErr("All dimensions and weight must be positive.");

    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim(),
      length: +form.length,
      width: +form.width,
      height: +form.height,
      weight: +form.weight,
      notes: form.notes || "",
    };

    persist(
      editId
        ? skus.map((s) => (s.id === editId ? { ...s, ...payload } : s))
        : [...skus, { ...payload, id: Date.now(), color: COLORS[skus.length % COLORS.length] }]
    );

    resetForm();
  };

  const startEdit = (s) => {
    setForm({
      name: s.name,
      sku: s.sku,
      length: String(s.length),
      width: String(s.width),
      height: String(s.height),
      weight: String(s.weight),
      notes: s.notes || "",
    });
    setEditId(s.id);
    setShowForm(true);
    setTab("skus");
    setFormErr("");
  };

  const dupSku = (s) => {
    setForm({
      name: s.name + " Copy",
      sku: s.sku + "-2",
      length: String(s.length),
      width: String(s.width),
      height: String(s.height),
      weight: String(s.weight),
      notes: s.notes || "",
    });
    setEditId(null);
    setShowForm(true);
    setTab("skus");
    setFormErr("");
  };

  const delSku = (id) => {
    persist(skus.filter((s) => s.id !== id));
    setCart((p) => p.filter((x) => x.skuId !== id));
  };

  const doCopy = async () => {
    try {
      await navigator.clipboard.writeText(toCSV(sortedSkus));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (_) {}
  };

  const doPaste = () => {
    const rows = fromCSV(pasteText, sortedSkus.length);
    if (!rows.length) {
      setPasteErr("No valid rows found.");
      return;
    }
    persist([...sortedSkus, ...rows]);
    setPasteText("");
    setPasteMode(false);
    setPasteErr("");
  };

  const runDifferentConfiguration = () => {
    setManualRowsByTrailer({});
    setEditorTrailer(null);
    setVariant((v) => v + 1);
    setTab("results");
  };

  const applyManualTrailer = (trailerIndex, rows) => {
    setManualRowsByTrailer((p) => ({ ...p, [trailerIndex]: rows }));
    setEditorTrailer(null);
  };

  const clearManualTrailer = (trailerIndex) => {
    setManualRowsByTrailer((p) => {
      const n = { ...p };
      delete n[trailerIndex];
      return n;
    });
  };

  return (
    <div style={{ fontFamily: "Inter, Arial, sans-serif", background: "#F8FAFC", minHeight: "100vh", color: "#0F172A" }}>
      <div style={{ background: "#FFFFFF", borderBottom: "1px solid #CBD5E1", padding: "18px 24px", display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap", boxShadow: "0 1px 8px rgba(15,23,42,0.04)" }}>
        <div style={{ background: "#D97706", color: "#FFFFFF", fontWeight: 900, fontSize: 22, padding: "8px 14px", borderRadius: 10 }}>LOAD</div>
        <div style={{ fontWeight: 800, fontSize: 24 }}>Trailer Calculator</div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8, flexWrap: "wrap" }}>
          {["load", "skus", "results"].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={btn(tab === t ? "#0F172A" : "#FFFFFF", tab === t ? "#FFFFFF" : "#334155", tab === t ? "#0F172A" : "#CBD5E1")}
            >
              {t === "load" ? `LOAD${cart.length ? ` (${cart.reduce((s, c) => s + c.qty, 0)})` : ""}` : t.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div style={{ maxWidth: 1240, margin: "0 auto", padding: "24px 16px" }}>
        {tab === "load" && (
          <div>
            <div style={{ ...card, marginBottom: 18 }}>
              <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <span style={{ color: "#D97706", fontWeight: 800, fontSize: 13 }}>TRAILER TYPE</span>
                {Object.keys(TRAILER_TYPES).map((t) => (
                  <button
                    key={t}
                    onClick={() => setTrailerType(t)}
                    style={btn(trailerType === t ? "#D97706" : "#FFFFFF", trailerType === t ? "#FFFFFF" : "#334155", trailerType === t ? "#D97706" : "#CBD5E1")}
                  >
                    {t}
                  </button>
                ))}
                <span style={{ marginLeft: "auto", color: "#475569", fontSize: 14, fontWeight: 600 }}>
                  {dims.length}"L × {dims.width}"W × {dims.height}"H · {dims.maxWeight.toLocaleString()} max
                </span>
              </div>
            </div>

            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search SKUs…" style={{ ...inp, width: 360, maxWidth: "100%", marginBottom: 14 }} />

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(255px, 1fr))", gap: 14, marginBottom: 22 }}>
              {filtered.map((s) => {
                const inCart = cart.find((c) => c.skuId === s.id);
                return (
                  <div key={s.id} style={{ ...card, border: `2px solid ${inCart ? s.color : "#E2E8F0"}` }}>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <div style={{ fontSize: 12, color: "#64748B", fontWeight: 700 }}>{s.sku}</div>
                      <div style={{ width: 12, height: 12, background: s.color, borderRadius: "50%" }} />
                    </div>
                    <div style={{ fontWeight: 800, fontSize: 20, margin: "8px 0 10px" }}>{s.name}</div>
                    <div style={{ fontSize: 14, color: "#334155", lineHeight: 1.8 }}>
                      <div>{s.length}" × {s.width}" × {s.height}"</div>
                      <div>{Math.floor(dims.height / s.height)} pcs if all same-size stack</div>
                    </div>

                    <div style={{ display: "flex", gap: 8, marginTop: 14, alignItems: "center" }}>
                      {inCart ? (
                        <>
                          <button onClick={() => updateQty(s.id, -1)} style={btn("#E2E8F0", "#0F172A", "#CBD5E1")}>−</button>
                          <input
                            type="number"
                            min={1}
                            value={inCart.qty}
                            onChange={(e) => setQtyDirect(s.id, e.target.value)}
                            style={{ width: 72, textAlign: "center", background: "#fff", border: `2px solid ${s.color}`, color: "#0F172A", fontFamily: "Inter, Arial, sans-serif", fontSize: 15, fontWeight: 700, padding: "8px 4px", borderRadius: 10 }}
                          />
                          <button onClick={() => updateQty(s.id, 1)} style={btn("#E2E8F0", "#0F172A", "#CBD5E1")}>+</button>
                        </>
                      ) : (
                        <button onClick={() => addToCart(s.id)} style={{ ...btn(s.color, "#FFFFFF", s.color), flex: 1 }}>
                          ADD PCS
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {cart.length > 0 && (
              <div style={card}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
                  <span style={{ color: "#D97706", fontWeight: 800, fontSize: 13 }}>LOAD LIST</span>
                  <button onClick={() => setCart([])} style={btn("#FFFFFF", "#475569", "#CBD5E1")}>CLEAR</button>
                </div>

                {cart.map((c) => {
                  const s = sortedSkus.find((x) => x.id === c.skuId);
                  if (!s) return null;
                  return (
                    <div key={c.skuId} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderBottom: "1px solid #E2E8F0", fontSize: 15 }}>
                      <div style={{ width: 8, height: 8, background: s.color, borderRadius: "50%" }} />
                      <span style={{ flex: 1, fontWeight: 600 }}>{s.name}</span>
                      <span style={{ color: "#475569" }}>{c.qty} pcs</span>
                    </div>
                  );
                })}

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 14 }}>
                  <button
                    onClick={() => {
                      setManualRowsByTrailer({});
                      setEditorTrailer(null);
                      setTab("results");
                    }}
                    style={{ ...btn("#0F172A", "#FFFFFF", "#0F172A"), width: "100%", fontWeight: 800, fontSize: 16, padding: "12px 0" }}
                  >
                    CALCULATE LOAD
                  </button>
                  <button
                    onClick={runDifferentConfiguration}
                    style={{ ...btn("#EFF6FF", "#1D4ED8", "#BFDBFE"), width: "100%", fontWeight: 800, fontSize: 16, padding: "12px 0" }}
                  >
                    RECALCULATE DIFFERENT
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "skus" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, gap: 8, flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ color: "#D97706", fontWeight: 800, fontSize: 14 }}>SKU LIBRARY ({sortedSkus.length})</span>
                <span style={{ fontSize: 12, color: savedPulse ? "#059669" : "#94A3B8", fontWeight: 700 }}>{savedPulse ? "✓ SAVED" : "AUTO-SAVED"}</span>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button onClick={doCopy} style={btn(copied ? "#059669" : "#FFFFFF", copied ? "#FFFFFF" : "#334155", copied ? "#059669" : "#CBD5E1")}>{copied ? "✓ COPIED" : "COPY ALL"}</button>
                <button onClick={() => { setPasteMode(!pasteMode); setPasteErr(""); setPasteText(""); }} style={btn(pasteMode ? "#0F172A" : "#FFFFFF", pasteMode ? "#FFFFFF" : "#334155", pasteMode ? "#0F172A" : "#CBD5E1")}>{pasteMode ? "CANCEL" : "PASTE IMPORT"}</button>
                <button onClick={() => { if (window.confirm("Reset to defaults?")) { persist(DEFAULT_SKUS); setCart([]); } }} style={btn("#FFFFFF", "#B91C1C", "#FCA5A5")}>RESET</button>
                <button onClick={() => showForm && !editId ? resetForm() : (setShowForm(true), setEditId(null), setFormErr(""))} style={btn("#D97706", "#FFFFFF", "#D97706")}>
                  {showForm && !editId ? "CANCEL" : "+ NEW SKU"}
                </button>
              </div>
            </div>

            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search library…" style={{ ...inp, width: 360, maxWidth: "100%", marginBottom: 12 }} />

            {pasteMode && (
              <div style={{ ...card, border: "2px solid #99F6E4", marginBottom: 16 }}>
                <div style={{ color: "#0F766E", fontWeight: 800, fontSize: 13, marginBottom: 6 }}>PASTE SKU DATA</div>
                <div style={{ fontSize: 13, color: "#475569", marginBottom: 10, lineHeight: 1.7 }}>
                  Format: <strong>name, sku, length, width, height, weight, notes</strong>
                </div>
                <textarea value={pasteText} onChange={(e) => { setPasteText(e.target.value); setPasteErr(""); }} placeholder="4in block, FB-4, 48, 24, 4, 1," style={{ ...inp, height: 120, resize: "vertical" }} />
                {pasteErr && <div style={{ color: "#B91C1C", fontSize: 13, marginTop: 6 }}>{pasteErr}</div>}
                <button onClick={doPaste} style={{ ...btn("#0F766E", "#FFFFFF", "#0F766E"), marginTop: 10 }}>IMPORT</button>
              </div>
            )}

            {showForm && (
              <div style={{ ...card, border: "2px solid #FED7AA", marginBottom: 20 }}>
                <div style={{ color: "#D97706", fontWeight: 800, fontSize: 14, marginBottom: 14 }}>{editId ? "EDIT SKU" : "NEW SKU"}</div>
                {formErr && <div style={{ marginBottom: 12, color: "#B91C1C", fontSize: 13, border: "1px solid #FCA5A5", background: "#FEF2F2", padding: "10px 12px", borderRadius: 10 }}>{formErr}</div>}

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  {[["name", "Name"], ["sku", "SKU Code"], ["length", "Length (in)"], ["width", "Width (in)"], ["height", "Height (in)"], ["weight", "Weight per piece"]].map(([k, label]) => (
                    <div key={k}>
                      <div style={{ fontSize: 13, color: "#475569", fontWeight: 700, marginBottom: 6 }}>{label}</div>
                      <input value={form[k]} onChange={(e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setFormErr(""); }} style={inp} />
                    </div>
                  ))}
                  <div style={{ gridColumn: "1 / -1" }}>
                    <div style={{ fontSize: 13, color: "#475569", fontWeight: 700, marginBottom: 6 }}>NOTES</div>
                    <textarea value={form.notes} onChange={(e) => { setForm((f) => ({ ...f, notes: e.target.value })); setFormErr(""); }} style={{ ...inp, minHeight: 70, resize: "vertical" }} />
                  </div>
                </div>

                <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
                  <button onClick={saveForm} style={btn("#D97706", "#FFFFFF", "#D97706")}>{editId ? "SAVE CHANGES" : "ADD SKU"}</button>
                  <button onClick={resetForm} style={btn("#FFFFFF", "#475569", "#CBD5E1")}>CANCEL</button>
                </div>
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {filtered.map((s) => (
                <div key={s.id} style={card}>
                  <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
                    <div style={{ width: 12, height: 12, background: s.color, borderRadius: "50%", flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: 200 }}>
                      <div style={{ fontWeight: 800, fontSize: 16 }}>{s.name}</div>
                      <div style={{ fontSize: 14, color: "#475569", marginTop: 3 }}>
                        {s.sku} · {s.length}"×{s.width}"×{s.height}"
                      </div>
                      {s.notes && <div style={{ fontSize: 13, color: "#64748B", marginTop: 4 }}>{s.notes}</div>}
                    </div>
                    <button onClick={() => startEdit(s)} style={btn("#FFFFFF", "#475569", "#CBD5E1")}>EDIT</button>
                    <button onClick={() => dupSku(s)} style={btn("#ECFDF5", "#0F766E", "#A7F3D0")}>COPY</button>
                    <button onClick={() => delSku(s.id)} style={btn("#FEF2F2", "#B91C1C", "#FECACA")}>DEL</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "results" && (
          <div>
            {cart.length === 0 ? (
              <div style={{ ...card, textAlign: "center", color: "#64748B", padding: 60, fontSize: 16 }}>NO ITEMS — GO TO LOAD TAB</div>
            ) : (
              <>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
                  <button onClick={runDifferentConfiguration} style={btn("#EFF6FF", "#1D4ED8", "#BFDBFE")}>RECALCULATE DIFFERENT</button>
                  <button onClick={() => { setManualRowsByTrailer({}); setEditorTrailer(null); setVariant(0); }} style={btn("#FFFFFF", "#475569", "#CBD5E1")}>RESET VARIANTS</button>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12, marginBottom: 20 }}>
                  {[
                    ["TRAILERS NEEDED", result.trailers.length, "#D97706"],
                    ["TOTAL PIECES", result.totalUnits, "#0F766E"],
                    ["TOTAL STACKS", result.totalStacks, "#2563EB"],
                    ["MIXED STACKS", result.mixedStacks, "#7C3AED"],
                  ].map(([label, val, color]) => (
                    <div key={label} style={{ ...card, borderTop: `4px solid ${color}` }}>
                      <div style={{ fontSize: 12, color: "#64748B", fontWeight: 700, marginBottom: 8 }}>{label}</div>
                      <div style={{ fontSize: 28, fontWeight: 900, color }}>{val}</div>
                    </div>
                  ))}
                </div>

                {result.warnings.length > 0 && (
                  <div style={{ ...card, border: "2px solid #FCD34D", background: "#FFFBEB", marginBottom: 18 }}>
                    <div style={{ color: "#B45309", fontWeight: 800, fontSize: 13, marginBottom: 8 }}>⚠ LOAD WARNINGS</div>
                    {result.warnings.map((w, i) => <div key={i} style={{ color: "#78350F", fontSize: 14, marginBottom: 4 }}>• {w}</div>)}
                  </div>
                )}

                {result.trailers.map((trailer, ti) => {
                  const usedPct = Math.min(100, (trailer.usedLength / dims.length) * 100);
                  const floorPct = Math.min(100, (trailer.usedFloorArea / (dims.length * dims.width)) * 100);
                  const packList = buildPackingList(trailer);
                  const isManual = !!manualRowsByTrailer[ti];

                  return (
                    <div key={ti} style={{ ...card, marginBottom: 18, border: "1px solid #CBD5E1" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10, flexWrap: "wrap", gap: 10 }}>
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                            <span style={{ color: "#D97706", fontWeight: 900, fontSize: 18 }}>TRAILER {ti + 1} — {trailerType}</span>
                            <span style={{ fontSize: 12, fontWeight: 700, padding: "3px 10px", borderRadius: 20, background: "#EFF6FF", color: "#1D4ED8" }}>
                              {trailer.totalStacks} stacks · {trailer.totalUnits} pcs
                            </span>
                            {isManual && (
                              <span style={{ fontSize: 12, fontWeight: 700, padding: "3px 10px", borderRadius: 20, background: "#ECFDF5", color: "#166534" }}>
                                CUSTOMIZED
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: 14, color: "#475569", fontWeight: 600, marginTop: 6 }}>
                            {Math.round(usedPct)}% length · {Math.round(floorPct)}% floor · {trailer.mixedStacks} mixed stacks
                          </div>
                        </div>

                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          <button onClick={() => setEditorTrailer(editorTrailer === ti ? null : ti)} style={btn("#FFFFFF", "#1D4ED8", "#BFDBFE")}>
                            {editorTrailer === ti ? "CLOSE CUSTOMIZE" : "CUSTOMIZE TRAILER"}
                          </button>
                          {isManual && (
                            <button onClick={() => clearManualTrailer(ti)} style={btn("#FEF2F2", "#B91C1C", "#FECACA")}>
                              CLEAR CUSTOM
                            </button>
                          )}
                          <button onClick={() => printPackingSlip(trailer, dims, trailerType, ti + 1, packList)} style={btn("#0F766E", "#FFFFFF", "#0F766E")}>
                            PRINT PACKING SLIP
                          </button>
                        </div>
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
                        {[
                          ["LENGTH USED", usedPct / 100, "#0F766E"],
                          ["FLOOR USED", floorPct / 100, "#2563EB"],
                        ].map(([label, pct, color]) => (
                          <div key={label}>
                            <div style={{ fontSize: 12, color: "#64748B", marginBottom: 6, fontWeight: 700 }}>{label}</div>
                            <div style={{ background: "#E2E8F0", height: 8, borderRadius: 999 }}>
                              <div style={{ height: "100%", background: color, width: `${Math.min(100, pct * 100)}%`, borderRadius: 999 }} />
                            </div>
                          </div>
                        ))}
                      </div>

                      <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", padding: 12, borderRadius: 12, marginBottom: 12 }}>
                        <div style={{ fontSize: 12, color: "#64748B", fontWeight: 800, marginBottom: 6 }}>TRAILER LAYOUT</div>
                        <TopView trailer={trailer} trailerDims={dims} />
                      </div>

                      {editorTrailer === ti && (
                        <ManualTrailerEditor
                          trailer={trailer}
                          trailerIndex={ti}
                          skuLib={sortedSkus}
                          onApply={applyManualTrailer}
                          onClose={() => setEditorTrailer(null)}
                        />
                      )}

                      <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", padding: 14, borderRadius: 12, marginBottom: 10 }}>
                        <div style={{ color: "#64748B", fontSize: 12, fontWeight: 800, marginBottom: 10 }}>PACKING LIST</div>

                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 8 }}>
                          {packList.pieces.map((item) => (
                            <div key={item.skuId} style={{ background: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: 10, padding: "10px 14px", fontSize: 15, fontWeight: 700, color: "#334155", display: "flex", alignItems: "center", gap: 10 }}>
                              <div style={{ width: 12, height: 12, background: item.color, borderRadius: 3 }} />
                              {item.pieces} pcs — {item.name}
                            </div>
                          ))}
                        </div>

                        <div style={{ marginTop: 14 }}>
                          <div style={{ color: "#64748B", fontSize: 12, fontWeight: 800, marginBottom: 8 }}>STACK BREAKDOWN</div>
                          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 8 }}>
                            {packList.stacks.map((s) => (
                              <div key={s.key} style={{ background: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: 10, padding: "10px 14px", fontSize: 14, color: "#334155" }}>
                                <div style={{ fontWeight: 800 }}>{s.stacks} stack{s.stacks > 1 ? "s" : ""}</div>
                                <div style={{ marginTop: 4 }}>{s.lines.join(" · ")}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", padding: 12, borderRadius: 12 }}>
                        <div style={{ color: "#64748B", fontSize: 12, fontWeight: 800, marginBottom: 8 }}>TRAILER TOTALS</div>
                        {Object.values(trailer.skuBreakdown).map((entry) => (
                          <div key={entry.skuId} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: "#334155", padding: "6px 0", borderBottom: "1px solid #E2E8F0" }}>
                            <div style={{ width: 10, height: 10, background: entry.color, borderRadius: 2 }} />
                            <span style={{ flex: 1 }}>{entry.name} ({entry.sku})</span>
                            <span style={{ fontWeight: 700 }}>{entry.pieces} pcs</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}