/** @prose
 * # Departures
 *
 * Where this repository departs from craftz's rules, as `craftz rules holds` says.
 */
export default {
  codeHealth: {
    complexity: { target: 20, over: 16 },
    functionLoc: { target: 50, over: 23 },
    depth: { target: 4, over: 5 },
    params: { target: 4, over: 15 },
    fileLoc: { target: 300, over: 5 },
  },
};
