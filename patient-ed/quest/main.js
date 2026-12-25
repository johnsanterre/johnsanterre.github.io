// The patient demo library's entry point, kept out of index.html so the page runs under a policy that forbids inline scripts.
import { start } from './kit.js';
import afibClots from './demos/afib-clots.js';
import plaqueStatins from './demos/plaque-statins.js';
import pcsk9 from './demos/pcsk9.js';
import kidneyFilter from './demos/kidney-filter.js';
import copdTrappedAir from './demos/copd-trapped-air.js';
import oxygenIntoBlood from './demos/oxygen-into-blood.js';
import glaucoma from './demos/glaucoma.js';
import cataract from './demos/cataract.js';
import kneeArthritis from './demos/knee-arthritis.js';
import antibioticsViruses from './demos/antibiotics-viruses.js';
import insulinKey from './demos/insulin-key.js';
import slippedDisc from './demos/slipped-disc-sciatica.js';
import carpalTunnel from './demos/carpal-tunnel.js';
import epidural from './demos/epidural.js';
import kidneyStones from './demos/kidney-stones.js';
import scansCompared from './demos/scans-compared.js';

start([afibClots, plaqueStatins, pcsk9, kidneyFilter, kidneyStones, copdTrappedAir, oxygenIntoBlood, glaucoma, cataract, kneeArthritis, slippedDisc, carpalTunnel, epidural, antibioticsViruses, insulinKey, scansCompared]);
