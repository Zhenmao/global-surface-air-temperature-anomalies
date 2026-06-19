export default class ColorLegend {
  constructor({ el, color, tickFormat, unit }) {
    this.el = el;
    this.color = color;
    this.tickFormat = tickFormat;
    this.unit = unit;
    this.init();
  }

  init() {
    this.width = 320;
    this.marginTop = 20;
    this.marginRight = 0;
    this.marginBottom = 16;
    this.marginLeft = 0;
    this.swatchSize = 16;
    this.height = this.marginTop + this.marginBottom + this.swatchSize;

    this.container = d3.select(this.el).classed("color-legend", true);
    this.svg = this.container.append("svg");
    this.swatchesG = this.svg.append("g").attr("class", "swatches");
    this.annotationsG = this.svg.append("g").attr("class", "annotations");
    this.axisG = this.svg.append("g").attr("class", "axis");

    new ResizeObserver(this.resized.bind(this)).observe(this.el);

    this.render();
  }

  resized() {
    this.width = this.el.clientWidth;

    this.svg
      .attr("width", this.width)
      .attr("height", this.height)
      .attr("viewBox", [0, 0, this.width, this.height]);

    this.render();
  }

  render() {
    const thresholds = this.color.thresholds();
    const tickValues = d3.range(thresholds.length);
    const tickFormat = (i) => this.tickFormat(thresholds[i]);
    const swatches = this.color.range();
    const x = d3
      .scaleLinear()
      .domain([-1, swatches.length - 1])
      .rangeRound([this.marginLeft, this.width - this.marginRight]);

    this.swatchesG
      .selectChildren()
      .data(swatches)
      .join((enter) =>
        enter
          .append("rect")
          .attr("y", this.marginTop)
          .attr("height", this.swatchSize)
          .attr("fill", (d) => d),
      )
      .attr("x", (d, i) => x(i - 1))
      .attr("width", (d, i) => x(i) - x(i - 1));

    this.annotationsG
      .attr("transform", `translate(0,${this.marginTop})`)
      .selectChildren()
      .data([
        {
          text: "Cooler than average",
          fill: swatches.at(0),
          x: this.marginLeft,
          textAnchor: "start",
        },
        {
          text: "Warmer than average",
          fill: swatches.at(-1),
          x: this.width - this.marginRight,
          textAnchor: "end",
        },
      ])
      .join((enter) =>
        enter
          .append("text")
          .style("fill", (d) => d.fill)
          .attr("text-anchor", (d) => d.textAnchor)
          .attr("y", -6)
          .text((d) => d.text),
      )
      .attr("x", (d) => d.x);

    this.axisG
      .attr("transform", `translate(0,${this.height - this.marginBottom})`)
      .call(
        d3
          .axisBottom(x)
          .tickFormat(tickFormat)
          .tickValues(tickValues)
          .tickSize(-this.swatchSize)
          .tickPadding(6),
      )
      .call((g) => g.select(".domain").remove())
      .call((g) =>
        g
          .select(".tick:last-child text")
          .text((d, i, n) => n[i].textContent + this.unit),
      );
  }
}
