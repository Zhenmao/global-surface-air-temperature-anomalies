import Tooltip from "./tooltip.js";

export default class Chart {
  constructor({ el, data, color, tickFormat, valueFormat, unit, chartType }) {
    this.el = el;
    this.data = data;
    this.color = color;
    this.tickFormat = tickFormat;
    this.valueFormat = valueFormat;
    this.unit = unit;
    this.chartType = chartType;
    this.init();
  }

  init() {
    this.height = 400;
    this.marginTop = 16;
    this.marginRight = 1;
    this.marginBottom = 16;
    this.marginLeft = 40;

    this.container = d3
      .select(this.el)
      .classed("chart", true)
      .on("pointerenter", this.moved.bind(this))
      .on("pointermove", this.moved.bind(this))
      .on("pointerleave", this.left.bind(this))
      .on("touchstart", (e) => e.preventDefault());

    this.svg = this.container.append("svg");
    this.xAxisG = this.svg.append("g").attr("class", "axis");
    this.yAxisG = this.svg.append("g").attr("class", "axis");

    this.canvas = this.container.append("canvas");

    this.highlight = this.container.append("div").attr("class", "highlight");

    this.tooltip = new Tooltip({ el: this.el });

    this.custom = d3.select(document.createElement("custom"));

    new ResizeObserver(this.resized.bind(this)).observe(this.el);
  }

  resized() {
    if (this.width === this.el.clientWidth) return;

    this.width = this.el.clientWidth;

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas
      .attr("width", this.width * this.dpr)
      .attr("height", this.height * this.dpr)
      .style("width", this.width + "px")
      .style("height", this.height + "px");

    this.ctx = this.canvas.node().getContext("2d");
    this.ctx.scale(this.dpr, this.dpr);

    this.svg
      .attr("width", this.width)
      .attr("height", this.height)
      .attr("viewBox", [0, 0, this.width, this.height]);

    this.computeLayout();
    this.renderXAxis();
    this.renderYAxis();
    this.bindData();
  }

  computeLayout() {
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

    switch (this.chartType) {
      case "bar":
        {
          this.xAccessor = (d) => d.date;
          this.yAccessor = (d) => d.value;
          const xDomain = this.data.map(this.xAccessor);
          this.x = d3
            .scaleBand()
            .domain(xDomain)
            .range([this.marginLeft, this.width - this.marginRight]);
          this.y = d3
            .scaleLinear()
            .domain(d3.extent(this.data, this.yAccessor))
            .range([this.height - this.marginBottom, this.marginTop])
            .nice();
          this.xTickValues = xDomain.filter(
            (d) => d[3] === "0" && d.slice(-3) === "Jan",
          );

          this.rectAttributeAccessors = {
            x: (d) => this.x(this.xAccessor(d)),
            y: (d) => Math.min(this.y(this.yAccessor(d)), this.y(0)),
            width: () => this.x.bandwidth(),
            height: (d) => Math.abs(this.y(this.yAccessor(d)) - this.y(0)),
          };

          this.delaunayAccessors = {
            x: (d) => this.x(this.xAccessor(d)) + this.x.bandwidth() / 2,
            y: () =>
              this.marginTop +
              (this.height - this.marginTop - this.marginBottom) / 2,
          };
        }
        break;

      case "strip":
        {
          this.xAccessor = (d) => d.date;
          this.yAccessor = null;
          const xDomain = this.data.map(this.xAccessor);
          this.x = d3
            .scaleBand()
            .domain(xDomain)
            .range([this.marginLeft, this.width - this.marginRight]);
          this.y = null;
          this.xTickValues = xDomain.filter(
            (d) => d[3] === "0" && d.slice(-3) === "Jan",
          );

          this.rectAttributeAccessors = {
            x: (d) => this.x(this.xAccessor(d)),
            y: () => this.marginTop,
            width: () => this.x.bandwidth(),
            height: () => this.height - this.marginTop - this.marginBottom,
          };

          this.delaunayAccessors = {
            x: (d) => this.x(this.xAccessor(d)) + this.x.bandwidth() / 2,
            y: () =>
              this.marginTop +
              (this.height - this.marginTop - this.marginBottom) / 2,
          };
        }
        break;

      case "heatmap":
        {
          this.xAccessor = (d) => d.year;
          this.yAccessor = (d) => d.month;
          const xDomain = [...new Set(this.data.map(this.xAccessor))];
          this.x = d3
            .scaleBand()
            .domain(xDomain)
            .range([this.marginLeft, this.width - this.marginRight]);
          this.y = d3
            .scaleBand()
            .domain(SHORT_MONTHS)
            .range([this.marginTop, this.height - this.marginBottom]);
          this.xTickValues = xDomain.filter((d) => d[3] === "0");

          this.rectAttributeAccessors = {
            x: (d) => this.x(this.xAccessor(d)),
            y: (d) => this.y(this.yAccessor(d)),
            width: () => this.x.bandwidth(),
            height: () => this.y.bandwidth(),
          };

          this.delaunayAccessors = {
            x: (d) => this.x(this.xAccessor(d)) + this.x.bandwidth() / 2,
            y: (d) => this.y(this.yAccessor(d)) + this.y.bandwidth() / 2,
          };
        }
        break;

      default:
        break;
    }

    this.data.forEach((d) => {
      d.x = this.rectAttributeAccessors.x(d);
      d.y = this.rectAttributeAccessors.y(d);
      d.width = this.rectAttributeAccessors.width(d);
      d.height = this.rectAttributeAccessors.height(d);
    });

    this.delaunay = d3.Delaunay.from(
      this.data,
      this.delaunayAccessors.x,
      this.delaunayAccessors.y,
    );
  }

  renderXAxis() {
    const tickValueSkipper = Math.max(
      1,
      Math.floor(
        this.xTickValues.length /
          ((this.width - this.marginLeft - this.marginRight) / 80),
      ),
    );

    const tickValues = this.xTickValues.filter(
      (_, i) => i % tickValueSkipper === 0,
    );

    this.xAxisG
      .attr("transform", `translate(0,${this.height - this.marginBottom})`)
      .selectChildren()
      .data(tickValues)
      .join((enter) =>
        enter
          .append("text")
          .attr("text-anchor", "middle")
          .attr("y", 6)
          .attr("dy", "0.71em"),
      )
      .attr(
        "transform",
        (d) => `translate(${this.x(d) + this.x.bandwidth() / 2},0)`,
      )
      .text((d) => d.slice(0, 4));
  }

  renderYAxis() {
    switch (this.chartType) {
      case "bar":
        {
          const tickValues = this.y
            .ticks((this.height - this.marginTop - this.marginBottom) / 50)
            .reverse();

          this.yAxisG
            .selectChildren()
            .data(tickValues, (d) => d)
            .join((enter) =>
              enter
                .append("g")
                .attr("class", "tick")
                .call((g) => g.append("line"))
                .call((g) => g.append("text").attr("y", -4)),
            )
            .attr("transform", (d) => `translate(0,${this.y(d)})`)
            .call((g) => g.select("line").attr("x2", this.width))
            .call((g) =>
              g
                .select("text")
                .text(
                  (d, i) => this.tickFormat(d) + (i === 0 ? this.unit : ""),
                ),
            );
        }
        break;

      case "strip":
        {
          this.yAxisG.selectChildren().remove();
        }
        break;

      case "heatmap":
        {
          const tickValues = this.y.domain();

          this.yAxisG
            .selectChildren()
            .data(tickValues, (d) => d)
            .join((enter) =>
              enter
                .append("g")
                .attr("class", "tick")
                .call((g) => g.append("text").attr("dy", "0.32em")),
            )
            .attr(
              "transform",
              (d) => `translate(0,${this.y(d) + this.y.bandwidth() / 2})`,
            )
            .call((g) => g.select("text").text((d) => d));
        }
        break;

      default:
        break;
    }
  }

  bindData() {
    if (this.timer) this.timer.stop();
    this.custom.selectChildren("*").interrupt();
    this.container.classed("is-transitioning", true);
    this.left();

    this.customRect = this.custom
      .selectChildren("rect")
      .data(this.data, (d) => d.date)
      .join((enter) =>
        enter
          .append("rect")
          .attr("x", (d) => d.x)
          .attr("y", (d) => d.y)
          .attr("width", (d) => d.width)
          .attr("height", 0)
          .attr("fill", (d) => this.color(d.value)),
      );

    this.customRect
      .transition()
      .duration(1000)
      .delay((d, i) => i * 1)
      .attr("x", (d) => d.x)
      .attr("y", (d) => d.y)
      .attr("width", (d) => d.width)
      .attr("height", (d) => d.height)
      .end()
      .then(() => {
        this.timer.stop();
        this.container.classed("is-transitioning", false);
      })
      .catch(() => {});

    this.timer = d3.timer(this.draw.bind(this));
  }

  draw() {
    this.ctx.clearRect(0, 0, this.width, this.height);

    this.customRect.each((d, i, ns) => {
      const n = ns[i];
      const x = +n.getAttribute("x");
      const y = +n.getAttribute("y");
      const width = +n.getAttribute("width");
      const height = +n.getAttribute("height");
      const fill = n.getAttribute("fill");

      this.ctx.fillStyle = fill;
      this.ctx.fillRect(x, y, width, height);
    });
  }

  moved(e) {
    const [px, py] = d3.pointer(e, this.el);

    const d = this.data[this.delaunay.find(px, py)];

    const { x, y, width, height } = d;
    const isHit = px >= x && px <= x + width && py >= y && py <= y + height;

    if (!isHit) return this.left();

    if (this.highlighted !== d) {
      this.highlighted = d;

      this.highlight
        .classed("is-visible", true)
        .style("left", x + "px")
        .style("top", y + "px")
        .style("width", width + "px")
        .style("height", height + "px");

      this.tooltip.show(
        /*html*/ `
        <div class="tooltip__title">${d.date}</div>
        <div class="tooltip__value">${this.valueFormat(d.value)} ${this.unit}</div>
        `,
        this.color(d.value),
      );
    }

    this.tooltip.move(px, py);
  }

  left() {
    this.highlighted = null;
    this.highlight.classed("is-visible", false);
    this.tooltip.hide();
  }

  updateChartType(chartType) {
    this.chartType = chartType;
    this.computeLayout();
    this.renderXAxis();
    this.renderYAxis();
    this.bindData();
  }
}
