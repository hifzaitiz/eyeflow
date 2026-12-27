import { mean, sd, shannonID, welfordID, linearRegression, effectiveWidth, throughput, summarise } from "../js/stats.js";

let pass = 0, fail = 0;
const close = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
function check(name, got, want, tol = 1e-6) {
  if (close(got, want, tol)) { pass++; console.log(`  ok   ${name}  = ${got}`); }
  else { fail++; console.log(`  FAIL ${name}: got ${got}, want ${want}`); }
}

console.log("stats.js");
check("mean", mean([1,2,3,4]), 2.5);
check("sd (sample, n-1)", sd([2,4,4,4,5,5,7,9]), 2.13808993, 1e-6);
check("sd of one sample", sd([5]), 0);
check("shannonID(100,10)", shannonID(100,10), Math.log2(11));
check("welfordID(100,10)", welfordID(100,10), Math.log2(20));

const perfect = [1,2,3,4,5].map(x => ({ x, y: 2*x + 3 }));
const r = linearRegression(perfect);
check("regression slope", r.b, 2);
check("regression intercept", r.a, 3);
check("regression r2 (perfect)", r.r2, 1);

const noisy = [{x:1,y:5},{x:2,y:7},{x:3,y:9},{x:4,y:12}];
const r2 = linearRegression(noisy);
check("noisy slope", r2.b, 2.3, 1e-9);
if (r2.r2 > 0.98 && r2.r2 < 1) { pass++; console.log(`  ok   noisy r2 in range = ${r2.r2.toFixed(4)}`); }
else { fail++; console.log(`  FAIL noisy r2 = ${r2.r2}`); }

check("effectiveWidth", effectiveWidth([-2,-1,0,1,2]), 4.133 * Math.sqrt(2.5), 1e-9);
check("throughput", throughput(200, 50, 1000), Math.log2(5), 1e-9);
check("throughput guards zero width", throughput(200, 0, 1000), 0);

const trials = [
  { A: 300, W: 60, mt: 900, dx: 5,  error: false },
  { A: 300, W: 60, mt: 1100, dx: -5, error: false },
  { A: 300, W: 60, mt: 1000, dx: 0,  error: true  },
];
const s = summarise(trials);
check("summarise n", s.n, 3);
check("summarise hits", s.hits, 2);
check("summarise errorRate", s.errorRate, 1/3, 1e-9);
check("summarise meanMT", s.meanMT, 1000);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
