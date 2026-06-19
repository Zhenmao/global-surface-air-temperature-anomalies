export default class Tooltip {
  constructor({ el }) {
    this.el = el;
    this.show = this.show.bind(this);
    this.move = this.move.bind(this);
    this.hide = this.hide.bind(this);
    this.init();
  }

  init() {
    this.bounds = d3.select(this.el);
    this.tooltip = this.bounds.append("div").attr("class", "tooltip");
  }

  show(content, color) {
    this.tooltip
      .html(content)
      .style("--color", color)
      .classed("is-visible", true);

    this.tRect = this.tooltip.node().getBoundingClientRect();
    this.bRect = this.bounds.node().getBoundingClientRect();
  }

  move(px, py) {
    let x = px - this.tRect.width / 2;
    if (x < 0) {
      x = 0;
    } else if (x + this.tRect.width > this.bRect.width) {
      x = this.bRect.width - this.tRect.width;
    }

    const yOffset = 16;
    let y = py - this.tRect.height - yOffset;
    if (y < 0) {
      y = py + yOffset;
    }

    this.tooltip.style("transform", `translate(${x}px,${y}px)`);
  }

  hide() {
    this.tooltip.classed("is-visible", false);
  }
}
