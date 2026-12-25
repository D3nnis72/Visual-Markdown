// One place for the chart fields, so renderer, check script and skill agree.
export const CHART_TYPES = ['bar', 'line', 'histogram', 'share', 'heatmap', 'waterfall', 'pareto', 'scatter', 'progress', 'kpi'];
export const CHART_FIELDS = ['type', 'x', 'y', 'color', 'percent', 'grouped', 'orientation', 'target', 'label', 'note', 'says', 'basis', 'source'];
export const CHART_REQUIRED = ['type', 'x', 'y', 'says', 'basis'];
export const CHART_VALUES = { percent: ['yes', 'no'], grouped: ['yes', 'no'], orientation: ['vertical', 'horizontal'] };
// Columns a type needs besides x and y.
export const CHART_NEEDS = { progress: ['target'] };
// Rows with these labels are sums. Charts skip them, a waterfall draws them as running totals.
export const TOTAL_LABEL = /^(gesamt|summe|insgesamt|total|sum)$/i;
// A bridge often has several running totals with a name of their own, such as "Total in scope".
export const WATERFALL_TOTAL_LABEL = /^(gesamt|summe|insgesamt|total|sum)(\s|$)/i;
// A share bar shows at most this many parts and folds the rest into one.
export const SHARE_MAX_PARTS = 6;
// Categorical slots, sand first. Validated with the dataviz palette script on white (light) and #141413 (dark):
// lightness band, chroma, contrast and normal-vision separation pass; the orange and green pair (slots 3 and 4)
// sits in the CVD floor band, which charts cover with their legend and direct labels.
// style.less swaps each light value for its dark step.
export const PALETTE = ['#a8782a', '#3d72ad', '#3b8f60', '#d0643a', '#8a5bb5', '#b5443d', '#7d8a24', '#c9618a'];
// Sequential sand ramp for heatmaps.
export const RAMP = ['#f1e6d2', '#7a5520'];
export const NEUTRAL = '#8f8b83';
// Light track behind progress bars; style.less swaps it in dark mode.
export const TRACK = '#efe6d6';
