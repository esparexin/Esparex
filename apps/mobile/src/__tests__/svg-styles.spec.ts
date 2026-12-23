import { parse } from "react-native-svg";
import { inlineStyles } from "react-native-svg/css";

it('applies SVG selectors to matching paths and preserves inline styles', () => {
  const source = `<svg><style>g > path.accent { fill: red }</style>
    <g><path class="accent"/><path class="accent" style="fill:blue"/><path/></g>
  </svg>`;
  const fills: unknown[] = [];
  parse(source, root => {
    const styled = inlineStyles(root);
    for (const group of styled.children) {
      if (typeof group === 'string' || group.tag !== 'g') continue;
      for (const path of group.children) {
        if (typeof path !== 'string') fills.push(path.style?.fill);
      }
    }
    return styled;
  });
  expect(fills).toEqual(['red', 'blue', undefined]);
});
