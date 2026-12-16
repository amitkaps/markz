/** @prose
 * # Departures
 *
 * Where this repository departs from craftz's rules, as `craftz rules holds` says.
 */
export default {
  codeHealth: {
    complexity: { target: 20, over: { 20: 16, 40: 1 } },
    functionLoc: { target: 50, over: { 50: 23, 100: 3 } },
    depth: { target: 4, over: { 4: 5 } },
    params: { target: 4, over: { 4: 15 } },
    fileLoc: { target: 300, over: { 300: 2, 600: 2 } },
    fileImports: { target: 10, over: { 10: 0 } },
    cycleImports: { target: 0, over: { 0: 0 } },
  },
};
