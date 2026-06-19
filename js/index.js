import Chart from "./chart.js";
import ColorLegend from "./color-legend.js";

d3.csv("data/data.csv", processRow).then((data) => {
  // Chart type toggle
  let chartType;
  const chartTypeInputs = document.querySelectorAll("input[name='chartType']");
  chartTypeInputs.forEach((input) => {
    if (input.checked) chartType = input.value;
    input.addEventListener("change", (event) => {
      chartType = event.target.value;
      chart.updateChartType(chartType);
    });
  });

  // Legend
  const color = getColorScale(data);
  new ColorLegend({
    el: document.querySelector("#colorLegend"),
    color,
    tickFormat: d3.format(".1f"),
    unit: "°C",
  });

  // Chart
  const chart = new Chart({
    el: document.querySelector("#chart"),
    data,
    color,
    tickFormat: d3.format(".1f"),
    valueFormat: d3.format(".2f"),
    unit: "°C",
    chartType,
  });
});

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
function processRow(row) {
  const parsed = new Date(row["month"]);
  const year = parsed.getUTCFullYear().toString();
  const month = SHORT_MONTHS[parsed.getUTCMonth()];
  const date = [year, month].join(" ");
  const value = +row["ano_91-20"];
  return {
    date,
    year,
    month,
    value,
  };
}

function getColorScale(data) {
  const colors = d3.quantize(d3.interpolateRdBu, 10).reverse();
  return d3.scaleQuantize().domain([-1, 1]).range(colors);
}
