/* ---------- default seed data ---------- */
const DEFAULT_UNITS = [
  {id:uid(), name:'Aurora B03', project:'Aurora', active:true, btLocation:'Aurora B03', currentPhase:'', crntTrade:'', ctEnd:null, nextTrade:'', lastWalkDate:null, riskOverride:null},
  {id:uid(), name:'Aurora B04', project:'Aurora', active:true, btLocation:'Aurora B04', currentPhase:'', crntTrade:'', ctEnd:null, nextTrade:'', lastWalkDate:null, riskOverride:null},
  {id:uid(), name:'Aurora B16', project:'Aurora', active:true, btLocation:'Aurora B16', currentPhase:'', crntTrade:'', ctEnd:null, nextTrade:'', lastWalkDate:null, riskOverride:null},
  {id:uid(), name:'Aurora B17', project:'Aurora', active:true, btLocation:'Aurora B17', currentPhase:'', crntTrade:'', ctEnd:null, nextTrade:'', lastWalkDate:null, riskOverride:null},
  {id:uid(), name:'Aurora B18', project:'Aurora', active:true, btLocation:'Aurora B18', currentPhase:'', crntTrade:'', ctEnd:null, nextTrade:'', lastWalkDate:null, riskOverride:null},
  {id:uid(), name:'Juniper B01', project:'Juniper', active:true, btLocation:'Juniper B01', currentPhase:'', crntTrade:'', ctEnd:null, nextTrade:'', lastWalkDate:null, riskOverride:null},
  {id:uid(), name:'Juniper B12', project:'Juniper', active:true, btLocation:'Juniper B12', currentPhase:'', crntTrade:'', ctEnd:null, nextTrade:'', lastWalkDate:null, riskOverride:null},
  {id:uid(), name:'Juniper B20', project:'Juniper', active:true, btLocation:'Juniper B20', currentPhase:'', crntTrade:'', ctEnd:null, nextTrade:'', lastWalkDate:null, riskOverride:null},
];

/* Original source for Current Phase options, kept only as the fallback for
   when phaseSequence (below) hasn't been seeded yet - derived from the
   actual synced schedule data (state.schedule[].subject), alphabetical
   since there's no real build-order information in schedule data to sort
   by. extraValue keeps a unit's already-set phase in the list even if it no
   longer appears in the schedule, so it doesn't silently disappear. */
function scheduleSubjectOptions(extraValue){
  const set = new Set();
  for(const s of state.schedule){ if(s.subject) set.add(s.subject.trim()); }
  if(extraValue) set.add(extraValue.trim());
  return [...set].filter(Boolean).sort((a,b)=>a.localeCompare(b));
}

/* The real source for every phase dropdown (Log Round's Current Phase and
   Next Trade) - a flat, ordered list Josh keeps current via a
   Supabase-connected Claude chat (state.phaseSequence), not anything
   derived from schedule data or sorted alphabetically. Falls back to
   scheduleSubjectOptions() whole-sale when phaseSequence hasn't been
   seeded yet (or was cleared to empty), so nothing breaks before Josh sets
   it up.

   One normalization on top of phaseSequence's own order: wherever a
   "Pre-X" entry and its matching "X" entry both exist (case-insensitive),
   "Pre-X" is moved to sit immediately before "X" in the rendered list,
   regardless of where each one actually falls in phaseSequence - so Josh
   (or chat) doesn't have to carefully interleave every Pre-/real pair by
   hand for it to display correctly. A "Pre-X" with no matching "X" in the
   list is left exactly where it is.

   extraValue (a unit's already-set phase) is appended if it isn't already
   in the list, same safety net scheduleSubjectOptions() already had - an
   old value that's since been removed from phaseSequence must still show
   up correctly wherever it's already saved (see currentPhaseChecklistGroup
   below for the matching side of that same guarantee). */
function phaseSequenceOptions(extraValue){
  const seqRaw = Array.isArray(state.phaseSequence) ? state.phaseSequence : [];
  const cleaned = seqRaw.filter(p => typeof p==='string' && p.trim());
  if(cleaned.length===0) return scheduleSubjectOptions(extraValue);

  // De-dupe case-insensitively, keeping first-seen casing and position.
  const seen = new Set();
  const list = [];
  for(const raw of cleaned){
    const p = raw.trim();
    const lower = p.toLowerCase();
    if(seen.has(lower)) continue;
    seen.add(lower);
    list.push(p);
  }

  // Pull every "Pre-X" that has a matching "X" out of the list, keyed by
  // the base name it belongs before; everything else (including a
  // "Pre-X" with no match) stays in `rest`, in its original order.
  const lowerSet = new Set(list.map(p=>p.toLowerCase()));
  const preForBase = new Map();
  const rest = [];
  for(const p of list){
    const lower = p.toLowerCase();
    if(lower.startsWith('pre-')){
      const baseName = lower.slice(4);
      if(lowerSet.has(baseName)){ preForBase.set(baseName, p); continue; }
    }
    rest.push(p);
  }
  const result = [];
  for(const p of rest){
    const lower = p.toLowerCase();
    if(preForBase.has(lower)) result.push(preForBase.get(lower));
    result.push(p);
  }

  if(extraValue){
    const trimmed = extraValue.trim();
    if(trimmed && !result.some(p=>p.toLowerCase()===trimmed.toLowerCase())) result.push(trimmed);
  }
  return result;
}

function businessDaysBetween(fromISO, toISO){
  const d = new Date(fromISO);
  const to = new Date(toISO);
  let count = 0;
  while(d < to){
    d.setUTCDate(d.getUTCDate()+1);
    const day = d.getUTCDay();
    if(day!==0 && day!==6) count++;
  }
  return count;
}

/* Mon-Sun range containing today, using the same local-date logic as the
   rest of the app (todayISO/addDays — no timezone conversion beyond that). */
function currentWeekRange(){
  const today = todayISO();
  const dow = new Date(today+'T00:00:00').getDay(); // 0=Sun..6=Sat
  const mondayOffset = dow===0 ? -6 : 1-dow;
  const weekStart = addDays(today, mondayOffset);
  const weekEnd = addDays(weekStart, 6);
  return {weekStart, weekEnd};
}

function computeRisk(u){
  if(u.riskOverride) return u.riskOverride;
  if(!u.lastWalkDate) return '🔴';
  const days = businessDaysBetween(u.lastWalkDate, todayISO());
  if(days<1) return '🟢';
  if(days<2) return '🟡';
  return '🔴';
}

const CHECKLIST_GROUPS_SEED = [
{id:uid(),name:'Pre-Cribbing',milestone:'Excavation',offsetDays:2,matchPhase:'form footings',items:[{id:uid(),text:'booked structural rebar inspection where applicable (5-plex and up)'},{id:uid(),text:'flat hole + party walls cut lower'},{id:uid(),text:'sewer trench backfilled'},{id:uid(),text:'sewer trench slope correct for plumbers'}]},
{id:uid(),name:'Pre-Excavation',milestone:'Excavation',offsetDays:2,matchPhase:'excavation',items:[{id:uid(),text:'Excavation addressing for inspections'},{id:uid(),text:'hydrodig utilities'},{id:uid(),text:'staked out'},{id:uid(),text:'Footing layout to visualize horizontal space + grade layout for vertical space'}]},
{id:uid(),name:'Pre-Undergrounds',milestone:'Excavation',offsetDays:2,matchPhase:'pour walls',items:[{id:uid(),text:'Electric backer panel installed'},{id:uid(),text:'Order gas riser and get Jess from ATCO on site to inspect and work order them'},{id:uid(),text:'MARK GRADES: unit numbers'},{id:uid(),text:'MARK GRADES: UTILITIES'},{id:uid(),text:'Support for gas riser'},{id:uid(),text:'Groundworks gravel'},{id:uid(),text:'MARK GRADES: LANDSCAPING'}]},
{id:uid(),name:'Pre-Backfill',milestone:'Excavation',offsetDays:2,matchPhase:'backfill',items:[{id:uid(),text:'panel backer and meter banks installed (ladder/lift)'},{id:uid(),text:'water main tail stubbed out 8-10ft above grade in mech rooms (Heritage)'}]},
{id:uid(),name:'Pre-Framing',milestone:'Excavation',offsetDays:2,matchPhase:'backfill',items:[{id:uid(),text:'Print/post/send all SI\'s/CO\'s/Selections + notify sticky trades'},{id:uid(),text:'Remove window well braces before framing, where applicable'},{id:uid(),text:'consolidate and notify trades of all IFC\'s/SI/Selections'}]},
{id:uid(),name:'FRAME CHECK: Pre-IPD',milestone:'Framing',offsetDays:2,matchPhase:'framing',items:[{id:uid(),text:'Joists/trusses accessible for fire stopping'},{id:uid(),text:'Tubs/showers fit AFTER drywall'},{id:uid(),text:'Braces removed'},{id:uid(),text:'Concrete floors flat for flooring install; line up self-leveling'}]},
{id:uid(),name:'FRAME CHECK: Exterior',milestone:'Framing',offsetDays:2,matchPhase:'framing',items:[{id:uid(),text:'Correct fascia size'},{id:uid(),text:'insulation stops secure to building exterior'},{id:uid(),text:'entry doors operate'},{id:uid(),text:'exterior sheathing lifting holes patched'},{id:uid(),text:'Roof access hatch cut'},{id:uid(),text:'Soffit backing'},{id:uid(),text:'Roof vents cut'},{id:uid(),text:'DensGlass firestopping in proper areas'},{id:uid(),text:'Exterior sheathing flush for siding/stone'}]},
{id:uid(),name:'FRAME CHECK: ALL Rooms',milestone:'Framing',offsetDays:2,matchPhase:'framing',items:[{id:uid(),text:'1)architectural/structural 2) mechanical 3) drywallers'},{id:uid(),text:'Windows work/correct RO'},{id:uid(),text:'HVAC holes cut/framed'},{id:uid(),text:'Walls and ceilings level/straight/square'},{id:uid(),text:'Light switch locations are convenient'},{id:uid(),text:'top floor insulation stops secure'},{id:uid(),text:'Fire stopped properly at party walls and trusses + no party wall spacer blocks'},{id:uid(),text:'Doors work/correct RO'},{id:uid(),text:'check structural details in all areas where necessary'},{id:uid(),text:'Plumbing walls installed prior to cabinet mark out'},{id:uid(),text:'Floors flat and no deflection/squeaks'},{id:uid(),text:'UNITS CLEANED AND SWEPT'},{id:uid(),text:'top floor attic hatch installed'},{id:uid(),text:'Can it batt insulate/foam insulate/blown insulate/poly/board/tape?'},{id:uid(),text:'top floor uplift blocks'}]},
{id:uid(),name:'FRAME CHECK: Garage',milestone:'Framing',offsetDays:2,matchPhase:'framing',items:[{id:uid(),text:'door cripples point loaded to garage slab; see structural detail where necessary'},{id:uid(),text:'Exterior and Garage to house doors operate'},{id:uid(),text:'OH door backing'}]},
{id:uid(),name:'FRAME CHECK: Powder Room/Bathrooms',milestone:'Framing',offsetDays:2,matchPhase:'framing',items:[{id:uid(),text:'TP and towel bar backing installed correct location/height'},{id:uid(),text:'Mirrors on flat/level walls'},{id:uid(),text:'studs @ 20in from back of tub to anchor water lines and valves'},{id:uid(),text:'Joists don\'t compete with plumbing'},{id:uid(),text:'Tub/shower fits AFTER IPD @ 60in length'}]},
{id:uid(),name:'FRAME CHECK: Kitchen',milestone:'Framing',offsetDays:2,matchPhase:'framing',items:[{id:uid(),text:'(Heritage model) plumbing wall set with 1in gap from exterior wall to give HVAC heat run 7in of room'},{id:uid(),text:'cabinet backing @ 36in and 93in from floor OR studs @ 16in OC'}]},
{id:uid(),name:'FRAME CHECK: Laundry',milestone:'Framing',offsetDays:2,matchPhase:'framing',items:[{id:uid(),text:'minimum 36in laundry machine depth after plumbing walls (Heritage models)'}]},
{id:uid(),name:'FRAME CHECK: Stairs',milestone:'Framing',offsetDays:2,matchPhase:'framing',items:[{id:uid(),text:'Stairs centered on stairwells and doors/openings'},{id:uid(),text:'Under stairs backing'},{id:uid(),text:'Stair nosing on/off per selections'},{id:uid(),text:'Handrail backing correct at main runs/winders/landings'},{id:uid(),text:'Baseboard area STRAIGHT'},{id:uid(),text:'headroom correct and sloped ceiling correct (check structural detail where necessary)'},{id:uid(),text:'stairs centered on FINISHED OPENING'},{id:uid(),text:'upper stairs 36in high stub wall correct height and anchored to floors system'}]},
{id:uid(),name:'FRAME CHECK: Living Room/Bedrooms',milestone:'Framing',offsetDays:2,matchPhase:'framing',items:[{id:uid(),text:'General room list'},{id:uid(),text:'Closet door RO\'s'}]},
{id:uid(),name:'FRAME CHECK: Mechanical Room',milestone:'Framing',offsetDays:2,matchPhase:'framing',items:[{id:uid(),text:'(Bella\'s) blocking to separate batts from foam insulation'},{id:uid(),text:'(Heritage model) underside of stairs backing @ 1ft OC for more holding power'}]},
{id:uid(),name:'FRAME CHECK: Decks/Porches',milestone:'Framing',offsetDays:2,matchPhase:'framing',items:[{id:uid(),text:'roof vent holes cut as required'},{id:uid(),text:'roof soffit dropped as necessary'},{id:uid(),text:'posts point loaded to sonotubes or slab'},{id:uid(),text:'deck posts built out as per architectural drawings'}]},
{id:uid(),name:'FRAME CHECK: Post-Rough-In\'s Backframing',milestone:'Framing',offsetDays:2,matchPhase:'hvac rough in',items:[{id:uid(),text:'OH door wall and ceiling backing'},{id:uid(),text:'underside of stairs backing @ 2ft on center'},{id:uid(),text:'firestopping drywall installed at winders/landings where next to party wall'},{id:uid(),text:'Ceiling drops: garages/powder rooms/Bella garage entry hallways'},{id:uid(),text:'Bulkheads'},{id:uid(),text:'handrail backing @ 32in on center; check at winders'},{id:uid(),text:'Bath fan backing'},{id:uid(),text:'Ceiling drop at deck soffit'},{id:uid(),text:'Top floor uplift blocks'},{id:uid(),text:'Garage OH door backing in middle, side posts, ceiling at 10ft in on tracks and 8ft in on motor'}]},
{id:uid(),name:'Pre-Rough-ins',milestone:'Framing',offsetDays:2,matchPhase:'framing',items:[{id:uid(),text:'Window sheets'},{id:uid(),text:'IPD completed'},{id:uid(),text:'Plumber roof penetrations'},{id:uid(),text:'Construction knobs'},{id:uid(),text:'Cabinets marked out'},{id:uid(),text:'Construction heat in basements or garages'},{id:uid(),text:'Blue mats inside garages and outside front entries for mud control'},{id:uid(),text:'All exterior spotless'}]},
{id:uid(),name:'Pre-HVAC rough-in',milestone:'Rough-In',offsetDays:2,matchPhase:'plumbing rough in',items:[{id:uid(),text:'Plumbers sweep'},{id:uid(),text:'Plumbers cleaned up hole cuts'},{id:uid(),text:'verify plumber rough selections correct'},{id:uid(),text:'Plumbers reinstall studs taken out for moving tubs'}]},
{id:uid(),name:'Spray Paint',milestone:'Rough-In',offsetDays:2,matchPhase:'framing',items:[{id:uid(),text:'flooring layout'},{id:uid(),text:'all HVAC'},{id:uid(),text:'all electrical'}]},
{id:uid(),name:'Pre-rough city inspections',milestone:'Rough-In',offsetDays:2,matchPhase:'fire stopping',items:[{id:uid(),text:'shower head roughs at correct height 7ft max'},{id:uid(),text:'booked architectural and structural inspections + city inspections where applicable'},{id:uid(),text:'waterline pressure holding'},{id:uid(),text:'verify all rough selections correct'},{id:uid(),text:'gas exterior stub address tags'},{id:uid(),text:'gas line pressure holding'},{id:uid(),text:'Spray paint electric and HVAC (one color is fine)'},{id:uid(),text:'Spray paint checklist'},{id:uid(),text:'kitchen OTR vent and wiring centered on range and hidden by cabinet or shroud'},{id:uid(),text:'Sawdust sweep/vac'},{id:uid(),text:'Order gas meters'}]},
{id:uid(),name:'Pre-Insulation and Drywall',milestone:'Rough-In',offsetDays:2,matchPhase:'fire stopping',items:[{id:uid(),text:'Drywall frame check (drywall foreman) is COMPLETE'},{id:uid(),text:'X4 furnace filters each unit'},{id:uid(),text:'All walls and floors can be insulated/boarded/taped with respect to mechanical installs'}]},
{id:uid(),name:'Pre-Boarding',milestone:'Rough-In',offsetDays:2,matchPhase:'fire stopping',items:[{id:uid(),text:'HVAC hood fans proper location to cabinets'},{id:uid(),text:'Framed backing to tie-in insulation/poly'},{id:uid(),text:'Can I board it? Can I tape it?'},{id:uid(),text:'Walls straight for tile'},{id:uid(),text:'Floor cut sheets onto windows and tubs/showers'},{id:uid(),text:'Party wall studs installed'},{id:uid(),text:'Ceiling backing at intersections/dead ends'},{id:uid(),text:'Tub damage'}]},
{id:uid(),name:'Pre-Taping',milestone:'Drywall',offsetDays:2,matchPhase:'boarding',items:[{id:uid(),text:'shower head holes not cut too large'},{id:uid(),text:'long hallways and stairs aren\'t wavy (dead bodies from frame check)'},{id:uid(),text:'OTR vent holes not cut too large'},{id:uid(),text:'Floor cut sheets onto windows and tubs/showers'},{id:uid(),text:'Buried mechanical items: switches/receptacles/bath fans'},{id:uid(),text:'corners straight for tile'},{id:uid(),text:'basement bulkheads steel framed'},{id:uid(),text:'Slokker door stops'}]},
{id:uid(),name:'Pre-S1',milestone:'Drywall',offsetDays:2,matchPhase:'prime',items:[{id:uid(),text:'spotless for priming'},{id:uid(),text:'CHANGE FURNACE FILTER'},{id:uid(),text:'textured, sanded, vacuumed on schedule'},{id:uid(),text:'Vacuum + wipe out showers and tubs'}]},
{id:uid(),name:'Pre-OTR',milestone:'Finishing',offsetDays:2,matchPhase:'floor qc',items:[{id:uid(),text:'tile/granite backsplash installed'},{id:uid(),text:'correct OTR/hood fans delivered as per selections/CO\'s'}]},
{id:uid(),name:'Pre-Flooring',milestone:'Finishing',offsetDays:2,matchPhase:'paint 1st coat',items:[{id:uid(),text:'Floor cut sheets posted'},{id:uid(),text:'self-level concrete assessed and installed where applicable for LVP (AT FRAME CHECK IDEALLY DONE BEFORE DRYWALL START)'},{id:uid(),text:'Tubs cleaned out for tile workers'},{id:uid(),text:'S1 carpenters correct subfloor locations for tile'},{id:uid(),text:'CHANGE FURNACE FILTER'},{id:uid(),text:'baseboard installed at correct height carpet vs. LVP'},{id:uid(),text:'confirm correct flooring and tile delivered'}]},
{id:uid(),name:'Pre-S2 Carpentry',milestone:'Finishing',offsetDays:2,matchPhase:'floor qc',items:[{id:uid(),text:'floor protection put down'},{id:uid(),text:'cleaned/sweeped of garbage and dust'},{id:uid(),text:'S2 hardware correct delivery'},{id:uid(),text:'flooring done installation'},{id:uid(),text:'HVAC holes cut out'},{id:uid(),text:'Swiffer LVP'}]},
{id:uid(),name:'Pre-Trade Finals',milestone:'Finishing',offsetDays:2,matchPhase:'floor qc',items:[{id:uid(),text:'CHANGE FURNACE FILTER'},{id:uid(),text:'S2 carpenter done and cleaned up'},{id:uid(),text:'flooring done and ready for HVAC final'}]},
{id:uid(),name:'Pre-Final Inspection and Appliances',milestone:'Finishing',offsetDays:2,matchPhase:'plumbing final',items:[{id:uid(),text:'con walk to-do list done (Slokker staff + YOU)'},{id:uid(),text:'CONSTRUCTION IS COMPLETE AND ALL IS READY FOR FINAL INSPECTION'},{id:uid(),text:'correct appliances delivered'},{id:uid(),text:'HERITAGES ONLY: remove laundry room doors and DAP baseboard'}]},
{id:uid(),name:'Con Walk and Pre-Occupancy',milestone:'Finishing',offsetDays:2,matchPhase:'construction walk through',items:[{id:uid(),text:'organize cabinets',subgroup:'Con Walk'},{id:uid(),text:'install BELLA powder room mirrors',subgroup:'Con Walk'},{id:uid(),text:'sweep/pressure wash garages/driveways/porches/decks/patios',subgroup:'Con Walk'},{id:uid(),text:'all mechanical OPERATIONAL AND SECURED',subgroup:'Con Walk'},{id:uid(),text:'WOCD locks OPERATIONAL AND SECURED',subgroup:'Con Walk'},{id:uid(),text:'garage door remotes x2 into kitchen drawer with all appliance manuals',subgroup:'Con Walk'},{id:uid(),text:'smoke detector shower caps',subgroup:'Con Walk'},{id:uid(),text:'paint tag out',subgroup:'Con Walk'},{id:uid(),text:'drydex garage man doors',subgroup:'Con Walk'},{id:uid(),text:'appliance clocks',subgroup:'Con Walk'},{id:uid(),text:'mechanical room spotless',subgroup:'Con Walk'},{id:uid(),text:'remove protective film on exterior door latches and sills',subgroup:'Con Walk'},{id:uid(),text:'CHANGE FURNACE FILTER',subgroup:'Con Walk'},{id:uid(),text:'bipass door bumpers',subgroup:'Con Walk'},{id:uid(),text:'handrail brackets reinstalled by painters',subgroup:'Con Walk'},{id:uid(),text:'black entry mat',subgroup:'Con Walk'},{id:uid(),text:'mech room panel labels',subgroup:'Stress Tests'},{id:uid(),text:'lights',subgroup:'Stress Tests'},{id:uid(),text:'smoke detectors',subgroup:'Stress Tests'},{id:uid(),text:'appliances',subgroup:'Stress Tests'},{id:uid(),text:'hot water tanks',subgroup:'Stress Tests'},{id:uid(),text:'bath fans',subgroup:'Stress Tests'},{id:uid(),text:'ventilation fan switch',subgroup:'Stress Tests'},{id:uid(),text:'outlets/switches',subgroup:'Stress Tests'},{id:uid(),text:'humidifier',subgroup:'Stress Tests'},{id:uid(),text:'tubs/sinks',subgroup:'Stress Tests'},{id:uid(),text:'exterior cleaned and graded for safety',subgroup:'Exterior Pre-Occ'},{id:uid(),text:'safe access to units',subgroup:'Exterior Pre-Occ'},{id:uid(),text:'utilities safe access and/or closed and secured',subgroup:'Exterior Pre-Occ'}]},
{id:uid(),name:'Possession',milestone:'Finishing',offsetDays:2,matchPhase:'possession',exactMatch:true,items:[{id:uid(),text:'cleaners done'},{id:uid(),text:'humidifier plugged in and ON'},{id:uid(),text:'check all sinks appliances WATER ON'},{id:uid(),text:'doors rekey'},{id:uid(),text:'cabinets organized'},{id:uid(),text:'appliance clocks'}]}
];
CHECKLIST_GROUPS_SEED.forEach(g => { g.estimatedMinutes = 20; });

/* ---------- Playbook engine seed ---------- */
/* One-time seed for the `playbook` app_data key (migratePlaybookSeed_v1
   below) - a looser, chat-tunable sibling to PHASE_CHECKLIST_SEED above.
   Each rule: phase/anchor/offsetDays locate it against a unit's projected
   phase timeline (runPlaybookEngine below); type is a display/grouping
   hint (book/check/verify/gate/standard/remind); hiddenBy names what
   covers the thing being checked (surfaces it in the Look-Ahead screen's
   "check before it's covered" bucket); cost feeds both display and this
   app's own priority/dueType mapping when a rule fires into a real task;
   season/projects narrow where a rule applies; gate marks a hard go/no-go;
   chain links rules that depend on the same external trigger (e.g.
   roof-to-heat); needsInput/inputNote flag a rule Josh still needs to
   fill in a real number/detail for (surfaced as a badge in the Playbook
   editor) - a rule with needsInput still fires as written in the
   meantime, inputNote is guidance for Josh, not a blocker. */
const PLAYBOOK_SEED = [
  {id:'pb_001', phase:'Excavation', anchor:'start', offsetDays:-5, type:'check', text:"Check 7-day forecast for dig and cribbing; line up fallback work if weather threatens", trade:'Excavator', hiddenBy:null, cost:'high', season:'all', projects:['all'], gate:false, needsInput:false, active:true},
  {id:'pb_002', phase:'Excavation', anchor:'start', offsetDays:-7, type:'book', text:"Frost plan: ground heaters/blankets booked so dig and footings aren't stalled", trade:'Excavator', hiddenBy:null, cost:'high', season:'winter', projects:['all'], gate:false, needsInput:false, active:true},
  {id:'pb_003', phase:'Excavation', anchor:'end', offsetDays:0, type:'verify', text:"Over-dig clearance is at least 24\" before excavator leaves site (cribber's requirement)", trade:'Excavator', hiddenBy:'Cribbing', cost:'high', season:'all', projects:['all'], gate:true, needsInput:false, active:true},
  {id:'pb_004', phase:'Install Sewer Trench', anchor:'end', offsetDays:-3, type:'book', text:"Plumber + sewer line inspection booked (1-2 business day lead time) so trench can be backfilled before cribbers start", trade:'Plumber', hiddenBy:'Cribbing', cost:'high', season:'all', projects:['all'], gate:false, needsInput:false, active:true},
  {id:'pb_005', phase:'Cribbing', anchor:'start', offsetDays:-1, type:'gate', text:"READY FOR CRIBBING? Sewer inspection passed, trench backfilled, over-dig confirmed, forecast OK", trade:'Cribber', hiddenBy:null, cost:'high', season:'all', projects:['all'], gate:true, needsInput:false, active:true},
  {id:'pb_006', phase:'Framing', anchor:'start', offsetDays:-7, type:'gate', text:"READY FOR FRAMING? Flatwork finish date confirmed, cure time met, framers confirmed", trade:'Concrete flatwork', hiddenBy:null, cost:'high', season:'all', projects:['all'], gate:true, needsInput:false, active:true},
  {id:'pb_007', phase:'Framing', anchor:'start', offsetDays:3, type:'book', text:"Book exterior backer board to follow framers as 1st/2nd floor goes up", trade:'Exterior', hiddenBy:null, cost:'medium', season:'all', projects:['all'], gate:false, needsInput:false, active:true},
  {id:'pb_008', phase:'Framing', anchor:'end', offsetDays:-5, type:'gate', text:"Framing finish date reconfirmed with framers; IPD and plumbing rough-in confirmed to start behind them", trade:'Framer', hiddenBy:null, cost:'high', season:'all', projects:['all'], gate:true, needsInput:false, active:true},
  {id:'pb_009', phase:'Roofing', anchor:'start', offsetDays:-14, type:'check', text:"If metal roof: full roofing takes ~10 days (3 prep + 4 base + 3 panel finish) vs ~7 for shingles - set this unit's Roofing phase duration accordingly in the Playbook editor", trade:'Roofer', hiddenBy:null, cost:'high', season:'all', projects:['all'], gate:false, needsInput:false, active:true},
  {id:'pb_010', phase:'Roofing', anchor:'start', offsetDays:-5, type:'gate', text:"READY FOR ROOFERS? Framing + Load Roof complete, roofers confirmed", trade:'Roofer', hiddenBy:null, cost:'high', season:'all', projects:['all'], gate:true, needsInput:false, active:true},
  {id:'pb_011', phase:'Roofing', anchor:'end', offsetDays:0, type:'book', text:"Roof 100% complete → book power meter inspection the same day (city won't pass it before)", trade:'Electrician', hiddenBy:null, cost:'high', season:'all', projects:['all'], gate:false, chain:'roof-to-heat', needsInput:false, active:true},
  {id:'pb_012', phase:'HVAC Rough-in', anchor:'start', offsetDays:-1, type:'verify', text:"Plumbers cut down mech room drains and cap them so HVAC can tie in furnace drain line", trade:'Plumber', hiddenBy:'Insulation', cost:'medium', season:'all', projects:['all'], gate:false, needsInput:false, active:true},
  {id:'pb_013', phase:'Gas Rough-in', anchor:'end', offsetDays:-3, type:'book', text:"Gas rough-in inspection booked ASAP; request gas meter install the moment it passes", trade:'Gas fitter', hiddenBy:null, cost:'high', season:'all', projects:['all'], gate:false, chain:'roof-to-heat', needsInput:false, active:true},
  {id:'pb_014', phase:'Electrical Rough-in', anchor:'end', offsetDays:-3, type:'check', text:"Power meter on by end of rough-ins? If not, escalate now", trade:'Electrician', hiddenBy:null, cost:'high', season:'all', projects:['all'], gate:false, chain:'roof-to-heat', needsInput:false, active:true},
  {id:'pb_015', phase:'Insulation', anchor:'start', offsetDays:-3, type:'gate', text:"READY FOR INSULATION? Power meter on, gas meter on, furnace running, rough-in inspections passed", trade:'Insulator', hiddenBy:null, cost:'high', season:'all', projects:['all'], gate:true, chain:'roof-to-heat', needsInput:false, active:true},
  {id:'pb_016', phase:'Stage 1 Finishing', anchor:'start', offsetDays:-21, type:'check', text:"Reconfirm drywall finish date BEFORE locking finishing bookings (booked 2–3 weeks out)", trade:'Drywaller', hiddenBy:null, cost:'high', season:'all', projects:['all'], gate:false, needsInput:false, active:true},
  {id:'pb_017', phase:'Texture', anchor:'start', offsetDays:0, type:'check', text:"Is drywall on pace for its confirmed finish? If slipping, warn finishing trades now, not later", trade:'Drywaller', hiddenBy:null, cost:'high', season:'all', projects:['all'], gate:false, needsInput:false, active:true},
  {id:'pb_018', phase:'Stage 2 Finishing', anchor:'end', offsetDays:0, type:'standard', text:"Finishing trades leave the unit clean — sign-off held until debris is gone", trade:'Finish carpenter', hiddenBy:null, cost:'medium', season:'all', projects:['all'], gate:false, needsInput:false, active:true},
  {id:'pb_019', phase:'Drywall touchups & sand', anchor:'end', offsetDays:0, type:'standard', text:"Drywall touch-up dust cleaned up before sign-off", trade:'Drywaller', hiddenBy:null, cost:'medium', season:'all', projects:['all'], gate:false, needsInput:false, active:true},
  {id:'pb_020', phase:'Paint 2nd coat', anchor:'end', offsetDays:0, type:'standard', text:"Painters clean touch-up dust and debris before sign-off", trade:'Painter', hiddenBy:null, cost:'medium', season:'all', projects:['all'], gate:false, needsInput:false, active:true},
  {id:'pb_021', phase:'Electrical Final', anchor:'start', offsetDays:-3, type:'verify', text:"Hot water tank hooked up properly so breakers go in at electrical final and plumbers can test hot water", trade:'Plumber', hiddenBy:null, cost:'medium', season:'all', projects:['all'], gate:false, needsInput:false, active:true},
  {id:'pb_022', phase:'Construction Clean', anchor:'start', offsetDays:-3, type:'gate', text:"CLEANERS LAST: drywall touch-ups and paint 2nd coat complete AND cleaned up before cleaners come", trade:'Cleaner', hiddenBy:null, cost:'high', season:'all', projects:['all'], gate:true, needsInput:false, active:true},
];

// Rebuilt per Josh's "By Phase" spreadsheet: one flat QC list per broad
// construction phase (not one per schedule item like the retired 145-group
// library). matchPhase links a group to the exact schedule item name Josh
// picks as a unit's Current Phase in round logging - only set once he's told
// us which schedule item a given list belongs to; groups without one yet
// still import and stay fully checkable, they just don't surface under
// "Current Phase Checklist" or in the Brief until they're mapped.
const PHASE_CHECKLIST_SEED = [
  {id:'pcg_pre_excavation_qc', name:'PRE-EXCAVATION QC', matchPhase:'Stake', exactMatch:true, items:[
    {id:uid(), text:'dirt dumping zone', subgroup:'QC'},
    {id:uid(), text:'hydrovac utilities', subgroup:'QC'},
    {id:uid(), text:'stake out booked', subgroup:'QC'},
    {id:uid(), text:'cut sheet from cribber', subgroup:'QC'},
    {id:uid(), text:'plans knowledge: grades of buildings and exteriors', subgroup:'QC'},
    {id:uid(), text:'plans knowledge: tar/weeping tile locations', subgroup:'QC'},
    {id:uid(), text:'plans knowledge: locations of exterior utilities on building', subgroup:'QC'},
    {id:uid(), text:'plans knowledge: "how it\'s built before it\'s built"', subgroup:'QC'},
  ]},
  {id:'pcg_excavation_qc', name:'EXCAVATION QC', matchPhase:'Excavation', exactMatch:true, items:[
    {id:uid(), text:'excavation cut as per plan', subgroup:'QC'},
    {id:uid(), text:'over-excavated for worker safety', subgroup:'QC'},
    {id:uid(), text:'utilities undamaged', subgroup:'QC'},
    {id:uid(), text:'dirt tracking cleaned from roads and curbs', subgroup:'QC'},
    {id:uid(), text:'curbs undamaged', subgroup:'QC'},
    {id:uid(), text:'sewer trench cut with adequate slope', subgroup:'QC'},
    {id:uid(), text:'electricy/gas utilities excavated to building', subgroup:'QC'},
    {id:uid(), text:'gas stub uncovered minimum 24"', subgroup:'QC'},
  ]},
  {id:'pcg_sewer_trench_qc', name:'SEWER TRENCH QC', matchPhase:'Install Sewer Trench', exactMatch:true, items:[
    {id:uid(), text:'site signage installed for inspection', subgroup:'QC'},
    {id:uid(), text:'no excess plumbing fittings as per code', subgroup:'QC'},
    {id:uid(), text:'sanitary/storm lines are correct 4" sizing', subgroup:'QC'},
    {id:uid(), text:'lines are stubbed into foundation according to SOG or BSMT', subgroup:'QC'},
    {id:uid(), text:'clean outs installed as per code', subgroup:'QC'},
    {id:uid(), text:'excavators backfilled flushto BOF', subgroup:'QC'},
    {id:uid(), text:'all material and dirt tracking cleaned', subgroup:'QC'},
    {id:uid(), text:'ATCO: book gas riser inspection as per cribbing schedule', subgroup:'QC'},
    {id:uid(), text:'tarps on site for cold weather concrete pours', subgroup:'QC'},
    {id:uid(), text:'water line stubbed out 8-10\' above grade', subgroup:'QC'},
  ]},
  {id:'pcg_foundations_qc', name:'FOUNDATIONS QC', matchPhase:'Strip Walls', exactMatch:true, items:[
    {id:uid(), text:'MARK GRADES: address/utilities/grades', subgroup:'QC'},
    {id:uid(), text:'groundworks gravel on site', subgroup:'QC'},
    {id:uid(), text:'utilities installed in correct locations', subgroup:'QC'},
    {id:uid(), text:'panel backer installed where applicable for utilities', subgroup:'QC'},
    {id:uid(), text:'plumbing knock outs in concrete installed as per plan', subgroup:'QC'},
  ]},
  {id:'pcg_undergrounds_qc', name:'UNDERGROUNDS QC', matchPhase:'Mark Grades', exactMatch:true, items:[
    {id:uid(), text:'electric and data lines installed as per plan', subgroup:'QC'},
    {id:uid(), text:'tar/weeping tile/gravel complete as necessary', subgroup:'QC'},
    {id:uid(), text:'utilities strapped to prevent movement during backfill', subgroup:'QC'},
  ]},
  {id:'pcg_backfill_qc', name:'BACKFILL QC', matchPhase:'Backfill', exactMatch:true, items:[
    {id:uid(), text:'send SI\'s/selections/CO\'s/IFC\'s as applicable', subgroup:'QC'},
    {id:uid(), text:'garaged sloped adequately', subgroup:'QC'},
    {id:uid(), text:'backfill accounting for slabs prep', subgroup:'QC'},
    {id:uid(), text:'exterior backfill to subgrade', subgroup:'QC'},
    {id:uid(), text:'winter heat for groundworks/slabs', subgroup:'QC'},
  ]},
  {id:'pcg_plumbing_groundworks_qc', name:'PLUMBING GROUNDWORKS QC', matchPhase:'Groundworks', exactMatch:true, items:[
    {id:uid(), text:'plumbing groundworks installed as per code', subgroup:'QC'},
    {id:uid(), text:'clean outs installed as per code', subgroup:'QC'},
    {id:uid(), text:'drains installed as per planned location and wall assembly', subgroup:'QC'},
    {id:uid(), text:'plumbing groundworks properly supported from sinking and lateral movement', subgroup:'QC'},
  ]},
  {id:'pcg_concrete_slabs_qc', name:'CONCRETE SLABS QC', matchPhase:'Pour Garage Slab', exactMatch:true, items:[
    {id:uid(), text:'slabs prepped and poured as per grades', subgroup:'QC'},
    {id:uid(), text:'garage 2% slope maintained', subgroup:'QC'},
    {id:uid(), text:'mechanical room height correct to grade', subgroup:'QC'},
    {id:uid(), text:'construction gas meter ordered and installed', subgroup:'QC'},
  ]},
  {id:'pcg_framing_qc', name:'FRAMING QC', matchPhase:'Frame Check', exactMatch:true, items:[
    {id:uid(), text:'architectural layout and dimensions as per plan', subgroup:'QC'},
    {id:uid(), text:'structural layout and dimensions as per plan', subgroup:'QC'},
    {id:uid(), text:'walls/ceilings straight/plumb', subgroup:'QC'},
    {id:uid(), text:'exterior door and window RO\'s square and operational', subgroup:'QC'},
    {id:uid(), text:'floors have no deflection or squeaks', subgroup:'QC'},
    {id:uid(), text:'partition walls built as per architectural and code requirements', subgroup:'QC'},
    {id:uid(), text:'insulation stops installed and secured', subgroup:'QC'},
    {id:uid(), text:'backing allows insulation/poly/drywall installation', subgroup:'QC'},
    {id:uid(), text:'interior door RO\'s to plan and accommodate casing', subgroup:'QC'},
    {id:uid(), text:'framing in for handrail/cabinet/appliance spacing', subgroup:'QC'},
    {id:uid(), text:'framed backing in for mechanical trades', subgroup:'QC'},
    {id:uid(), text:'bathrooms fit tubs/showers as per wall assembly', subgroup:'QC'},
    {id:uid(), text:'backing in for bathroom fixtures', subgroup:'QC'},
    {id:uid(), text:'joist layout in for plumbing drains', subgroup:'QC'},
    {id:uid(), text:'framing plumb/straight for tile locations', subgroup:'QC'},
    {id:uid(), text:'stairs correct for finished layout', subgroup:'QC'},
    {id:uid(), text:'stair headroom to code', subgroup:'QC'},
    {id:uid(), text:'stair handrail/underside backing', subgroup:'QC'},
    {id:uid(), text:'exterior plumb and aligned and backing in for all siding', subgroup:'QC'},
    {id:uid(), text:'fascia/soffit correct for roofing overhangs', subgroup:'QC'},
    {id:uid(), text:'roof access cut out', subgroup:'QC'},
    {id:uid(), text:'exterior partition firestopping installed', subgroup:'QC'},
    {id:uid(), text:'garage RO correct', subgroup:'QC'},
    {id:uid(), text:'garage ceiling and wall backing', subgroup:'QC'},
    {id:uid(), text:'garage structural components as per plan', subgroup:'QC'},
    {id:uid(), text:'deck structural components as per plan', subgroup:'QC'},
    {id:uid(), text:'BELLA: basement stair blocking for foam insulation', subgroup:'QC'},
    {id:uid(), text:'HERITAGE: laundry room fits machines', subgroup:'QC'},
    {id:uid(), text:'HERITAGE: end unit plumbing walls in for HVAC runs at exterior jogs', subgroup:'QC'},
    {id:uid(), text:'HERITAGE: kitchen wall inset for fridge', subgroup:'QC'},
  ]},
  {id:'pcg_rough_in_prep_qc', name:'ROUGH-IN PREP QC', matchPhase:'Load Roof', exactMatch:true, items:[
    {id:uid(), text:'All frame check lists complete', subgroup:'QC'},
    {id:uid(), text:'mud/snow control mats placed for accessibility', subgroup:'QC'},
    {id:uid(), text:'framing cleaned and swept', subgroup:'QC'},
    {id:uid(), text:'all rough-in mark outs completed', subgroup:'QC'},
    {id:uid(), text:'customer selections and flooring cuts finalized and posted in units', subgroup:'QC'},
    {id:uid(), text:'roofing completed', subgroup:'QC'},
    {id:uid(), text:'driveways prepped/poured', subgroup:'QC'},
    {id:uid(), text:'lay down area for drywall garbage and siding material', subgroup:'QC'},
    {id:uid(), text:'roofing material cleaned', subgroup:'QC'},
    {id:uid(), text:'roofing overhangs according to siding specs', subgroup:'QC'},
    {id:uid(), text:'construction heat on site and installed', subgroup:'QC'},
    {id:uid(), text:'construction door knobs installed', subgroup:'QC'},
    {id:uid(), text:'exterior clean and free of trip-hazards for following trades', subgroup:'QC'},
  ]},
  {id:'pcg_rough_in_qc', name:'ROUGH-IN QC', matchPhase:'Firestopping', exactMatch:true, items:[
    {id:uid(), text:'all rough-in\'s complete and photos', subgroup:'QC'},
    {id:uid(), text:'mechanical locations match plans (sinks/tubs/showers/appliances/mechanical room)', subgroup:'QC'},
    {id:uid(), text:'rough-in\'s do not conflict with each other', subgroup:'QC'},
    {id:uid(), text:'no framing damage', subgroup:'QC'},
    {id:uid(), text:'required blocking remains functional', subgroup:'QC'},
    {id:uid(), text:'mechanical clearances maintained', subgroup:'QC'},
    {id:uid(), text:'kitchen OTR to match mark out', subgroup:'QC'},
    {id:uid(), text:'roug-in\'s do not impede drywall, or can be covered by bulkheads', subgroup:'QC'},
    {id:uid(), text:'light switches correct height to stair handrails', subgroup:'QC'},
    {id:uid(), text:'light locations coordinate with bulkhead locations', subgroup:'QC'},
    {id:uid(), text:'penetrations properly fire stopped', subgroup:'QC'},
    {id:uid(), text:'all units cleaned and swept', subgroup:'QC'},
    {id:uid(), text:'gas meters ordered after inspections', subgroup:'QC'},
    {id:uid(), text:'gas exterior stubs address labels', subgroup:'QC'},
    {id:uid(), text:'rough-in components undamaged and protected', subgroup:'QC'},
    {id:uid(), text:'rough-ins coordinate with future finishes (ie. OTR/hoodfan)', subgroup:'QC'},
    {id:uid(), text:'all IPD drywall damage is fixed and/or tuck taped', subgroup:'QC'},
    {id:uid(), text:'HVAC cuts IPD as tight to plenums as possible', subgroup:'QC'},
    {id:uid(), text:'electricians secure drop ceiling wires', subgroup:'QC'},
  ]},
  {id:'pcg_exterior_roof_qc', name:'EXTERIOR/ROOF QC', matchPhase:'Boarding', exactMatch:true, items:[
    {id:uid(), text:'full siding pieces used in visible locations', subgroup:'QC'},
    {id:uid(), text:'tyvek and flashing layered according to design', subgroup:'QC'},
    {id:uid(), text:'siding ready for paint/eavestrough/handrails', subgroup:'QC'},
    {id:uid(), text:'garage doors/weatherstripping installed as per spec', subgroup:'QC'},
    {id:uid(), text:'handrails installed as per spec/code', subgroup:'QC'},
    {id:uid(), text:'all trade materials cleaned and removed', subgroup:'QC'},
    {id:uid(), text:'siding installed as per architectural patterns/colors', subgroup:'QC'},
  ]},
  {id:'pcg_insulation_qc', name:'INSULATION QC', matchPhase:'Insulation', exactMatch:true, items:[
    {id:uid(), text:'insulation batts/foam/blown-in installed as per assemblies', subgroup:'QC'},
    {id:uid(), text:'exterior openings spray foamed and sealed', subgroup:'QC'},
    {id:uid(), text:'framing and mechanical are not damaged', subgroup:'QC'},
    {id:uid(), text:'tubs/showers are not damaged', subgroup:'QC'},
    {id:uid(), text:'continuous air/vapour barrier throughout', subgroup:'QC'},
    {id:uid(), text:'insulation is dry and clean', subgroup:'QC'},
  ]},
  {id:'pcg_drywall_qc', name:'DRYWALL QC', matchPhase:'Taping', exactMatch:true, items:[
    {id:uid(), text:'garages boarded to accommodate garage door installation', subgroup:'QC'},
    {id:uid(), text:'mechanical penetration holes cut tight', subgroup:'QC'},
    {id:uid(), text:'drywall installed as per assemblies', subgroup:'QC'},
    {id:uid(), text:'bulkheads framed/boarded and are straight', subgroup:'QC'},
    {id:uid(), text:'drywall does not conflict with flooring/cabinets/tile', subgroup:'QC'},
    {id:uid(), text:'drywall vacuum includes window/door sills and tubs', subgroup:'QC'},
    {id:uid(), text:'locations for cabinets and mirrors are not bowed', subgroup:'QC'},
  ]},
  {id:'pcg_finishing_ph1_qc', name:'FINISHING PH1 QC', matchPhase:'Paint Vac', exactMatch:true, items:[
    {id:uid(), text:'primer on all surfaces and inside corners cut', subgroup:'QC'},
    {id:uid(), text:'S1 carpentry correct as per selections and flooring', subgroup:'QC'},
    {id:uid(), text:'S1 carpentry straight and secure', subgroup:'QC'},
    {id:uid(), text:'interior doors operate', subgroup:'QC'},
    {id:uid(), text:'cabinets level and plumb', subgroup:'QC'},
    {id:uid(), text:'cabinets accommodate tile backsplash and appliance dimensions', subgroup:'QC'},
    {id:uid(), text:'DW touch ups complete and fix any previous trade damage', subgroup:'QC'},
    {id:uid(), text:'change furnace filter', subgroup:'QC'},
    {id:uid(), text:'cabinet DAP is clean', subgroup:'QC'},
    {id:uid(), text:'cabinet cutouts in for mechanical', subgroup:'QC'},
  ]},
  {id:'pcg_finishing_ph2_qc', name:'FINISHING PH2 QC', matchPhase:'Tile', exactMatch:true, items:[
    {id:uid(), text:'change furnace filter', subgroup:'QC'},
    {id:uid(), text:'tubs clean for tile workers', subgroup:'QC'},
    {id:uid(), text:'paint coverage on all surfaces', subgroup:'QC'},
    {id:uid(), text:'correct countertops installed as per selections', subgroup:'QC'},
    {id:uid(), text:'countertop openings are correct for sinks and appliances', subgroup:'QC'},
    {id:uid(), text:'flush-mount kitchen/bath sinks installed as per selections', subgroup:'QC'},
    {id:uid(), text:'countertop seams/edges flush and tight', subgroup:'QC'},
    {id:uid(), text:'countertop cutouts in for mechanical', subgroup:'QC'},
  ]},
  {id:'pcg_finishing_ph3_qc', name:'FINISHING PH3 QC', matchPhase:'Floor QC', exactMatch:true, items:[
    {id:uid(), text:'tile complete for OTR install and shower glass measuring', subgroup:'QC'},
    {id:uid(), text:'HVAC floor holes cut out', subgroup:'QC'},
    {id:uid(), text:'correct OTR installed as per selections', subgroup:'QC'},
    {id:uid(), text:'LVP installed to be covered by baseboard and cabinet toe kicks', subgroup:'QC'},
    {id:uid(), text:'LVP joints tight and not cracking', subgroup:'QC'},
    {id:uid(), text:'LVP undamaged', subgroup:'QC'},
    {id:uid(), text:'flooring transitions smoothly and tight to baseboard/casing', subgroup:'QC'},
    {id:uid(), text:'carpet free of gaps and loose threads', subgroup:'QC'},
    {id:uid(), text:'mirrors/wire shelves/shower glass have been measured', subgroup:'QC'},
  ]},
  {id:'pcg_finishing_ph4_qc', name:'FINISHING PH4 QC', matchPhase:'Deliver Light Fixtures', exactMatch:true, items:[
    {id:uid(), text:'change furnace filter', subgroup:'QC'},
    {id:uid(), text:'S2 hardward installed and operational', subgroup:'QC'},
    {id:uid(), text:'house numbers installed; correct digits', subgroup:'QC'},
    {id:uid(), text:'mirrors tight to walls and level', subgroup:'QC'},
    {id:uid(), text:'wire shelving correct layout and all level', subgroup:'QC'},
    {id:uid(), text:'shower glass tight to fixtures', subgroup:'QC'},
    {id:uid(), text:'shower glass siliconed and waterproof', subgroup:'QC'},
    {id:uid(), text:'sliding shower doors do not rub each other', subgroup:'QC'},
    {id:uid(), text:'all installs are undamaged', subgroup:'QC'},
    {id:uid(), text:'installed hardware doesn’t impede mechanical', subgroup:'QC'},
  ]},
  {id:'pcg_finishing_finals_qc', name:'FINISHING FINALS QC', matchPhase:'Appliance Install', exactMatch:true, items:[
    {id:uid(), text:'plumbing fixtures as per selections', subgroup:'QC'},
    {id:uid(), text:'plumbing fixtures siliconed/DAP/escutcheons as per plan', subgroup:'QC'},
    {id:uid(), text:'plumbing leak-free', subgroup:'QC'},
    {id:uid(), text:'HVAC AC install as per selections', subgroup:'QC'},
    {id:uid(), text:'HVAC grills tight to floors and walls', subgroup:'QC'},
    {id:uid(), text:'HVAC furnace and HRV controllers tight to walls and operational', subgroup:'QC'},
    {id:uid(), text:'lights correct color as per  selections', subgroup:'QC'},
    {id:uid(), text:'lights centered on sinks/cabinets', subgroup:'QC'},
    {id:uid(), text:'lights tight to ceiling', subgroup:'QC'},
    {id:uid(), text:'switches/outlets tight to walls', subgroup:'QC'},
    {id:uid(), text:'all mechancial devices level/tight/flush', subgroup:'QC'},
    {id:uid(), text:'appliances installed and operational', subgroup:'QC'},
    {id:uid(), text:'appliances level', subgroup:'QC'},
    {id:uid(), text:'mechanical connections to appliances visually good', subgroup:'QC'},
    {id:uid(), text:'DW touch ups ready for final paint', subgroup:'QC'},
    {id:uid(), text:'window screens', subgroup:'QC'},
    {id:uid(), text:'self-closing doors', subgroup:'QC'},
    {id:uid(), text:'WOCD locks', subgroup:'QC'},
    {id:uid(), text:'door hinge screws color-match', subgroup:'QC'},
    {id:uid(), text:'all mechanical fixtures undamaged', subgroup:'QC'},
  ]},
  {id:'pcg_construction_qc', name:'CONSTRUCTION QC', matchPhase:'Construction Walkthrough', exactMatch:true, items:[
    {id:uid(), text:'homeowner eyes crooked/straight/clean', subgroup:'QC'},
    {id:uid(), text:'missing/incomplete fixtures', subgroup:'QC'},
    {id:uid(), text:'all fixtures operate interior and exterior', subgroup:'QC'},
    {id:uid(), text:'wall/ceiling/floor/window damage', subgroup:'QC'},
    {id:uid(), text:'all fixtures/hardware coordination has no conflicts', subgroup:'QC'},
    {id:uid(), text:'homeowner eyes transitions', subgroup:'QC'},
    {id:uid(), text:'exterior is accessible', subgroup:'QC'},
  ]},
  {id:'pcg_tasks_con_qc', name:'CONSTRUCTION QC TASKS', matchPhase:'Construction Clean', exactMatch:true, items:[
    {id:uid(), text:'appliance clocks', subgroup:'QC'},
    {id:uid(), text:'mechanical rooms spotless', subgroup:'QC'},
    {id:uid(), text:'pressure wash garage/porches/decks/driveways', subgroup:'QC'},
    {id:uid(), text:'remove door sill/latch films', subgroup:'QC'},
    {id:uid(), text:'remove smoke detector shower caps', subgroup:'QC'},
    {id:uid(), text:'organize cabinets', subgroup:'QC'},
    {id:uid(), text:'bipass door bumpers', subgroup:'QC'},
    {id:uid(), text:'change furnace filter', subgroup:'QC'},
    {id:uid(), text:'garage door remotes to kitchen', subgroup:'QC'},
    {id:uid(), text:'BELLA/MONARCH: powder room mirror install', subgroup:'QC'},
    {id:uid(), text:'paint tag for TU\'s', subgroup:'QC'},
  ]},
  {id:'pcg_possession_closeout', name:'POSSESSION TASKS', matchPhase:'Pre-Occ Walkthrough', exactMatch:true, items:[
    {id:uid(), text:'HWT turned ON', subgroup:'QC'},
    {id:uid(), text:'Humidifier plugged in and ON', subgroup:'QC'},
    {id:uid(), text:'Appliance clocks', subgroup:'QC'},
    {id:uid(), text:'Doors rekey', subgroup:'QC'},
    {id:uid(), text:'Check all sinks appliances WATER ON', subgroup:'QC'},
  ]},
];

// offsetDays: days BEFORE the matched schedule finish date the item is due.
// matchPhase: text used to match against synced schedule event subjects (case-insensitive substring).
const DEFAULT_MASTER = [
  {id:uid(), name:'Backing / Blocking Verification', milestone:'Framing', area:'All Rooms', offsetDays:5, matchPhase:'framing', notes:'Grab bars, floating vanities, wall-hung TV, heavy shelving — verify backing present before cover-up.'},
  {id:uid(), name:'Pre-Drywall Backing Re-Check', milestone:'Drywall', area:'All Rooms', offsetDays:2, matchPhase:'board', notes:'Last chance to confirm backing before it is covered.'},
];

/* ---------- state ---------- */
let state = { units:[], master:[], instances:[], defs:[], schedule:[], phaseSequence:[], playbook:[], phaseDurations:{}, playbookSettings:{}, checklistGroups:[], groupInstances:[], planOrder:[], safetyWalkthroughs:[], checklistVersions:[], qcInspections:[], fridayReviewCompletions:[], timeBlockLog:[], callBucketHours:{} };
let activeTab = 'brief';
let selectedScheduleUnit = null;
let selectedLogDate = null;
let expandedGroupIds = new Set();
let expandedPhaseOverflow = new Set();
let expandedUnitDefs = new Set();
let selectedRoundHistoryId = {};
let defsFilterTab = 'dated';
let checklistsFilterTab = 'due';
let logSearchQuery = null;
let safetyWalkthroughOpen = false;
let defSearchQuery = '';
let defMissingEstimateOnly = false;
let defOwnerFilter = 'all';
let unitSearchQuery = '';
let inactiveUnitsExpanded = false;
/* QC Phase Check in-progress UI state - which inspection (if any) currently
   has its "Add Discovered Item" form open, and the draft NEW/MERGED/REJECTED
   decisions being built up on the review screen before they're confirmed
   (keyed by discoveryId so progress survives re-rendering the same modal). */
let qcDiscoveryFormOpenFor = null;
let qcReviewDraft = {};
/* Week Overload strip (Brief tab) - which day's task list (if any) is
   currently expanded underneath the strip. Collapsed by default. */
let expandedWeekStripDay = null;
/* Brief Tab Week View (time-blocking) - which sub-view of the Brief tab is
   showing, and the Week View's own navigation state. weekViewAnchorDate is
   any date inside the week currently showing (null = this week) - the
   same full 7-day grid renders on phone and PC alike (see
   renderBriefWeekView in js/render.js); on a narrow screen it's just wider
   than the viewport and scrolls horizontally, same as any other wide
   table, rather than switching to a different single-day layout - that
   was tried first and dropped because it made dragging an item to a
   different day impossible on a phone (the other day simply wasn't
   rendered to drop onto). */
let briefViewMode = 'today';
let weekViewAnchorDate = null;
let weekViewAddCallOpenFor = null;

const LOG_HISTORY_SEED = [
{date:'2026-08-04', content:"**AB03:** Stage 1 finish carpenter on site, finishing Thursday 8/6; cabinet install to follow 8/7–8/11. Josh corrected three undersized door openings in unit 2234 and 2236 basements same-day. CSM Flooring scheduled Fri 8/7 to level unit 2234 basement floor.\n**AB04:** Stage 1 finish carpenter on site, finishing Thursday 8/6; cabinet install to follow 8/7–8/11. Basement development for unit 2240 underway: IPD completed today, plumbers rough-in/finish tomorrow, HVAC rough-in 8/6, floor leveling 8/7, electrical rough-in 8/10, full inspection 8/11.\n**AB16:** Painters on site, finishing 8/6. CSM Flooring up next, 8/7–8/14.\n**AB17:** Plumbing final on site, finishing 8/6; HVAC final up next. Added deficiencies to verify shelves/mirrors installed and install Slokker Homes powder room mirror.\n**JB01:** Still waiting on permit to begin construction; following up with office/Scott on 8/7.\n**JB12:** No activity change. Following up with C+J Co on NC rate for slab pour.\n**JB20:** No activity change.\n**Site-wide:** Curb stop walk completed — deficiencies logged for AB02/06/07/08/11/12 and AB13–18. Punch list added: bollard light bases, bollard lights install, city sidewalk/81st St/AB18 path."},
{date:'2026-08-05', content:"**Site-wide:** Main gas valve at entrance needs ATCO to lift to grade. Concrete forms to be removed 8/7 or 8/10. Hydrodig booked 8/11 to expose pipe/valve for ATCO. ATCO gas valve move completed today.\n**Elkwood/Cove leak:** Valve behind 143/145 Elkwood tested, ruled out. Main valve shut off, stopped leak. Landscapers contacted.\n**AB17:** Ensuite shower tile cut too large for valve — CSM Flooring replacing tile 8/6, plumbers reinstalling valve 8/7.\n**AB16:** Standing reminder logged — remove 2nd bin once AB16 reaches Pre-Final Inspection and Appliances phase.\n**Deficiencies added (15):** shower tile/valve, AC full install, Wolfberry signage stickers, Juniper curb stops, hose bib water, Okotoks BBQ, streetlight backfill, green bin move, AB16 2nd bin (conditional), vanity drywall, vanity lights, garage man door lights, unit 156 attendance, parking dirt/lumber, framer checklist.\n**Completed — overdue cleanup (12) + same-day (11):** see full list in Notion.\n**Playbook additions:** Framers clean up when finished; rough-in trades sweep/blow out; exterior spotless after framing.\n**Phz Checks added:** Pre-Rough-ins \"All exterior spotless\" item."},
{date:'2026-08-06', content:"**Completed:** trade email replies; AB03 hose bib check; Juniper curb stop sweep (photos/locations logged); AB17 full QC pass (hardware, latches, ensuite float, shelves/mirrors, plumbing finals); no trespassing signs + fence extension; Citywide Towing seacans cleared off Juniper green space; JB12 slab pour follow-up; bollard light base pours; parking dirt flattened; unit 156 attended.\n**Still open (carried to 8/7):** Nathan grind AB04 retaining wall; AB16 camera still gone; AB18 streetlight backfill; Custom Electric + AFL data wiring; AB04 string line re-expose.\n**Rescheduled:** AB17 powder room mirror → 8/10; C+J sidewalk/81st/AB18 path → pour Monday 8/10.\n**Curb stop check — Juniper:** Bldg 02/2217, Bldg 23/111, Bldg 22/125 need lowering; Bldg 21/135 both valves need lowering; Bldg 09/150 curb stop in sidewalk."},
{date:'2026-08-07', content:"**Completed:** AB04 electricians finished final rough-in (401/402); AB03 & AB04 basement flooring leveling complete; AB17 plumbers reinstalled shower valve; Aurora entry curb/sidewalk complete; Aurora entries cleaned up; site fencing complete; Wolfberry signage stickers installed.\n**Added:** Move DensGlass lift closer to curb for Integrity pickup — due 8/10.\n**Phase Check Log completed:** AB04 \"Pre-rough city inspections\" (10 items) marked done.\n**Rescheduled (9 items) → mostly Mon 8/10**, JB01 permit check → 8/13.\n**Notes:** Built Phase → Buildertrend Schedule Map (33 phases, offset rules). Buildertrend Schedules calendar confirmed live in Outlook."},
{date:'2026-08-10', content:"**Completed:** AB04 string line re-exposed for Custom/AFL data run; curb stop lowering pass complete (AB02/06/07/08/11/12, AB13–18); C+J finished city sidewalk/81st/AB18 path; Hung fixed all Aurora windows; site trailer exterior cleanup; no trespassing signs installed; AB04 unit 402 TV backing installed.\n**Missed/overdue, still open (14 items):** AB16 camera, Citywide Towing seacans (reopened), road patch, OTIS fill, JB20 backfill, AB04 roof/insulation, bollard lights, AB17 mirror/vanity drywall, HVAC/AC install, streetlight backfill, DensGlass lift, private property signs.\n**Phase Check Log overdue/due:** correct appliances (8/4), HERITAGES laundry doors (8/4), construction complete for final inspection (8/4), con walk to-do (8/4), furnace filters x4 (8/1), walls/floors insulated (8/1), drywall frame check (8/1).\n**Note:** compiled retroactively 8/11, no live entry made 8/10."},
{date:'2026-08-11', content:"**Completed (5, all before 8am):** HVAC/AC full install 2204(119); DensGlass lift moved; Citywide Towing seacans confirmed moved to Juniper green space; Hung's window fixes verified; AB04 unit 402 TV backing installed; dead-end road scraped; gas main valve safety-fenced (ATCO pending).\n**Tasks pushed (18 items)** — mostly backlog reasons, carried multiple days.\n**Phase Check Log due today (11 items):** floor protection, furnace filter, Swiffer LVP, cleaned/swept, S2 carpenter, S2 hardware, flooring ready for HVAC, OTR/hoodfan correct, flooring install, HVAC holes, tile/granite backsplash. Plus AB17 (8/4) and AB04 (8/1) carried overdue (7 items).\n**Weather:** High 19°C/Low 11°C, 60% shower chance, wildfire smoke expected.\n**Tomorrow's Buildertrend:** Aurora B03 countertops/drywall touch-up; B04 siding/spray foam; B16 carpet; B17 paint 2nd coat; JB01 no schedule yet (still Pre-Excavation/Waiting on Permit)."},
{date:'2026-08-12', content:"**Completed:** Citywide Towing seacan move confirmed at Juniper green space; private property signs up (fencing complete); curb stop lowering pass verified on-site.\n**Follow-ups closed:** JB01 PEAK utility locates booked; AB17 vanity drywall fix closed out.\n**Tasks pushed (17 items)** — mostly backlog carryover.\n**Phase Check Log:** no items due 8/12 specifically; AB16-template carried overdue (11 items, due 8/11); AB17 carried overdue (4, due 8/4); AB04 carried overdue (3, due 8/1).\n**Weather:** High 14°C/Low 10°C, showers + thunderstorm risk, 5-10mm rain, AQHI 3.\n**Tomorrow's Buildertrend:** B03 drywall touch-up cont.; B04 siding/spray foam/insulation begins; B16 carpet/floor QC/material delivery; B17 construction walk-through; JB01 still no schedule.\n**Data flag:** duplicate seacan-move records need reconciling; stale push-reason text on 2 records flagged for cleanup."},
{date:'2026-08-13', content:"**Completed:** AB17 powder room mirror installed; AB16 camera removed; large batch of AB17 (units 110/112) Phase Check items closed same-day (construction complete for final inspection, con walk to-do, 20+ finish items); trade emails with Regal, Centra, Classic Projects, Aesthetic Construction on unit 110/112 punch lists; Ultralite Doors confirmed AB16 garage door painting done, weatherstripping install requested; AB03 garage door install coordination with Ultralite.\n**Follow-ups closed:** Custom Electric/AFL crossings & data wiring; AB04 insulation blow-out.\n**Tasks pushed (13 items)** — mostly backlog carryover.\n**Phase Check Log:** AB17 due-today items (7 still Not Started: handrail brackets, garage remotes, bipass bumpers, mech room, humidifier, sweep/pressure wash, cabinets); AB16-template + AB04 carried overdue; AB17 completed today (24+ items).\n**Weather:** High 11°C/Low 8°C, 10-15mm rain morning + 5mm evening.\n**Tomorrow's Buildertrend:** B03 paint vac; B04 siding/insulation cont., order ext. paint; B16 OTR delivery, Stage 2 finishing begins; B17 tag touch-up begins; JB01 still no schedule.\n**Data flags:** 3 records with conflicting DONE/DO status across queries — flagged, not counted either way; duplicate seacan record still unreconciled; stale push-reason text flagged again."}
];

async function loadAll(){
  // Daily physical-task time budget, in minutes, for Josh-owned deficiencies only.
  // Trade-owned deficiencies and phase checks don't count against it — those
  // aren't blocks of Josh's personal time the way his own deficiencies are.
  state.dailyAllowanceMinutes = await sget('dailyAllowanceMinutes', 480);
  state.units = await sget('units', DEFAULT_UNITS);
  state.master = await sget('master', DEFAULT_MASTER);
  state.instances = await sget('instances', null);
  state.defs = await sget('defs', []);
  state.schedule = await sget('schedule', []);
  // The ordered master phase list every phase dropdown now draws from (see
  // phaseSequenceOptions() below) - day-to-day editing happens from a
  // Supabase-connected Claude chat, not from any UI in this app. The one
  // exception is migrateAddRoughInPhasesToSequence_v1 below, a single
  // controlled one-time structural patch (same spirit as every other
  // small migration in this file) - it still doesn't mean the app edits
  // this key as part of normal use.
  state.phaseSequence = await sget('phaseSequence', []);
  // Playbook engine: a projective layer on top of currentPhase/ctEnd (see
  // runPlaybookEngine() below). `playbook` is the rule library (id-keyed
  // array, so it gets the normal per-item chat-safe-writes merge);
  // `phaseDurations`/`playbookSettings` are small plain-object settings
  // Josh tunes, either from this app's own editor or a connected chat.
  state.playbook = await sget('playbook', []);
  state.phaseDurations = await sget('phaseDurations', {});
  state.playbookSettings = await sget('playbookSettings', { lookaheadDays: 14, winterMonths: [11,12,1,2,3], bufferDays: 0 });
  state.planOrder = await sget('planOrder', []);
  state.fridayReviewCompletions = await sget('fridayReviewCompletions', []);
  state.safetyWalkthroughs = await sget('safetyWalkthroughs', []);
  // Brief Tab Week View: an append-only history of every time-block
  // placement/move/completion (its own key, not folded into `defs`, so a
  // growing history never bloats the one blob every tab already reads on
  // load - see runWeekViewPatterns() below for what reads it back) and
  // where each day's Calls bucket itself currently sits in the grid (day ->
  // hour|null), kept separate from the calls themselves since one bucket
  // placement covers every call on that day at once.
  state.timeBlockLog = await sget('timeBlockLog', []);
  state.callBucketHours = await sget('callBucketHours', {});
  state.lastBackup = await sget('lastBackup', null);
  state.logHistory = await sget('logHistory', null);
  state.roundHistory = await sget('roundHistory', []);
  state.checklistGroups = await sget('checklistGroups', null);
  if(state.checklistGroups === null){
    state.checklistGroups = PHASE_CHECKLIST_SEED.slice();
    await sset('checklistGroups', state.checklistGroups);
  }
  state.groupInstances = await sget('groupInstances', null);
  if(state.groupInstances === null){
    state.groupInstances = [];
    for(const u of state.units){ if(u.active){ for(const g of state.checklistGroups){ state.groupInstances.push(makeGroupInstance(u.id,g.id)); } } }
    await sset('groupInstances', state.groupInstances);
  }
  state.checklistVersions = await sget('checklistVersions', []);
  state.qcInspections = await sget('qcInspections', []);
  if(state.logHistory === null){
    state.logHistory = LOG_HISTORY_SEED.slice();
    await sset('logHistory', state.logHistory);
  }
  // Playbook engine: rough-in phases must land in phaseSequence before
  // the seed migration hands out default phaseDurations, so these two
  // run first in the chain (per the spec's own "do this first").
  await migrateAddRoughInPhasesToSequence_v1();
  await migratePlaybookSeed_v1();
  await migratePlaybookFillInputs_v1();
  await migrateBriefWeekViewFields_v1();
  await migrateUnitNames();
  await migrateRoundsFields();
  await migrateDefIds();
  await migrateDefPriority();
  await migrateDefCategory();
  await migrateDefTaskFields_v1();
  await migrateDefDueType_v1();
  await migrateChecklistMatchPhases();
  await migrateSafetyWalkthroughShape();
  await migratePhaseChecklistRewrite_v1();
  await migratePossessionExactMatch_v1();
  await migrateClearPhaseChecklists_v1();
  await migratePhaseChecklistByPhaseSeed_v1();
  await migrateClearLegacyMasterChecklist_v1();
  await migrateChecklistGroupVersions_v1();
  await migrateEffortTierAndDeferCount_v1();
  await migrateRoughInFoamSealingItems_v1();
  await migrateRoughInFoamSealingReword_v1();
  await migrateRemoveDuplicateIpdItem_v1();
  if(state.instances === null){
    state.instances = [];
    for(const u of state.units){ if(u.active){ for(const m of state.master){ state.instances.push(makeInstance(u.id,m.id)); } } }
    await sset('instances', state.instances);
  }
  await sset('units', state.units);
  await sset('master', state.master);
  await archivePastDayLog();
  await runPlaybookEngine();
}

async function archivePastDayLog(){
  const last = await sget('lastLogSnapshotDate', null);
  const today = todayISO();
  if(last === null){
    await sset('lastLogSnapshotDate', today);
    return;
  }
  if(last < today){
    const alreadyArchived = state.logHistory.some(h=>h.date===last);
    if(!alreadyArchived){
      state.logHistory.push({date:last, content:buildDayLog(last), auto:true});
      await sset('logHistory', state.logHistory);
    }
    await sset('lastLogSnapshotDate', today);
  }
}

const NAME_MIGRATION_MAP = {
  'AB03':'Aurora B03', 'AB04':'Aurora B04', 'AB16':'Aurora B16', 'AB17':'Aurora B17', 'AB18':'Aurora B18',
  'JB01':'Juniper B01', 'JB12':'Juniper B12', 'JB20':'Juniper B20'
};
async function migrateUnitNames(){
  const done = await sget('migrated_unit_names_v2', false);
  if(done) return;
  let changed = false;
  for(const u of state.units){
    if(NAME_MIGRATION_MAP[u.name]){
      u.name = NAME_MIGRATION_MAP[u.name];
      u.btLocation = u.name;
      changed = true;
    }
  }
  if(changed) await sset('units', state.units);
  await sset('migrated_unit_names_v2', true);
}
async function migrateRoundsFields(){
  const done = await sget('migrated_rounds_v1', false);
  if(done) return;
  let changed = false;
  for(const u of state.units){
    if(u.currentPhase===undefined){ u.currentPhase=''; changed=true; }
    if(u.crntTrade===undefined){ u.crntTrade=''; changed=true; }
    if(u.ctEnd===undefined){ u.ctEnd=null; changed=true; }
    if(u.nextTrade===undefined){ u.nextTrade=''; changed=true; }
    if(u.lastWalkDate===undefined){ u.lastWalkDate=null; changed=true; }
    if(u.riskOverride===undefined){ u.riskOverride=null; changed=true; }
  }
  if(changed) await sset('units', state.units);
  await sset('migrated_rounds_v1', true);
}
async function migrateDefIds(){
  let changed = false;
  for(const d of state.defs){
    if(!d.id){ d.id = uid(); changed = true; }
  }
  if(changed) await sset('defs', state.defs);
}
const PRIORITY_ORDER = {High:0, Medium:1, Low:2};
async function migrateDefPriority(){
  let changed = false;
  for(const d of state.defs){
    if(!d.priority){ d.priority = 'Medium'; changed = true; }
  }
  if(changed) await sset('defs', state.defs);
}
const CATEGORY_ORDER = {Safety:0, Construction:1};
async function migrateDefCategory(){
  let changed = false;
  for(const d of state.defs){
    if(!d.category){ d.category = 'Construction'; changed = true; }
  }
  if(changed) await sset('defs', state.defs);
}

/* ---------- unified task model (Phase 1 — deficiencies only) ----------
   Foundation fields shared with any future "what/where/owner/verifier/
   due/follow-up/estimate/priority/status/timestamps/notes" task shape.
   Everything except verifier/followUpDate/startedAt/notes already existed
   on a deficiency under a different name (what=description, where=location,
   owner=owner, due_date=dueDate, estimated_duration=estimatedMinutes,
   created_at/completed_at=createdDate/completedDate) — those are left alone.
   Phase checklist groups/items are intentionally NOT touched: they stay
   their own thing, surfaced by currentPhaseChecklistGroup()/
   buildSuggestedPlan() off round-logging (currentPhase/lastWalkDate), not
   by anything in this migration. */
async function migrateDefTaskFields_v1(){
  const done = await sget('migrated_def_task_fields_v1', false);
  if(done) return;
  for(const d of state.defs){
    if(d.verifier === undefined) d.verifier = null;
    if(d.followUpDate === undefined) d.followUpDate = null;
    if(d.startedAt === undefined) d.startedAt = null;
    if(d.notes === undefined){
      // One-time enrichment: carry the existing single-string pushReason
      // into the new append-only notes log as its first historical entry,
      // without touching pushReason itself (the push/backlog UI still
      // reads/writes that field exactly as before).
      d.notes = d.pushReason
        ? [{ts: d.createdDate || null, text: d.pushReason, source: 'migrated_from_pushReason'}]
        : [];
    }
  }
  await sset('defs', state.defs);
  await sset('migrated_def_task_fields_v1', true);
}

/* fixed = anchored to dueDate exactly like every deficiency already
   behaves today (no behavior change). flexible = must be done on/before
   dueDate but the exact day is the system's call, via computeWeekSchedule()
   below. Every existing item defaults to fixed — flexible is opt-in only,
   nothing starts auto-moving without Josh explicitly marking it so. */
async function migrateDefDueType_v1(){
  let changed = false;
  for(const d of state.defs){
    if(!d.dueType){ d.dueType = 'fixed'; changed = true; }
  }
  if(changed) await sset('defs', state.defs);
}

/* Backfills the two fields the daily-item-cap rework needs on every
   existing deficiency, one-time, gated the same way every other schema
   change here is:
   - effortTier ('quick'|'substantial'): only meaningful for Josh-owned
     items (the cap only ever applies to those), derived from whatever
     numeric estimatedMinutes a Josh item already had — >=30 becomes
     'substantial', anything else (including no estimate at all) becomes
     'quick'. estimatedMinutes itself then gets overwritten to the new
     binary's flat mapping (10 for quick, 30 for substantial) so every
     Josh item's stored estimate is consistent with the tier going
     forward, per the explicit "map Quick/Substantial to a flat nominal
     value, don't quietly keep granular minutes" decision. Trade/
     Unassigned items are untouched — they never had this field and still
     don't need it.
   - deferCount: carries over whatever pushCount already recorded (the
     old, narrower "manually pushed via the capacity tool" counter) as
     the starting value for the new, broader "pushed/deferred to a later
     date for any reason" counter. pushCount itself is left alone,
     frozen at its historical value — nothing increments it anymore. */
async function migrateEffortTierAndDeferCount_v1(){
  const done = await sget('migrated_effort_tier_defer_count_v1', false);
  if(done) return;
  for(const d of state.defs){
    if(d.owner==='Josh' && !d.effortTier){
      d.effortTier = (d.estimatedMinutes||0)>=30 ? 'substantial' : 'quick';
      d.estimatedMinutes = d.effortTier==='substantial' ? 30 : 10;
    }
    if(d.deferCount===undefined) d.deferCount = d.pushCount||0;
  }
  await sset('defs', state.defs);
  await sset('migrated_effort_tier_defer_count_v1', true);
}

/* Computed, not stored — so editing owner/status through the existing
   modal (openEditDefModal, markDefDoneWithTimeCheck) can never desync a
   cached value. Mirrors the read-only-derived pattern already used by
   dueStatus()/computeRisk()/groupStatus(). MY_ACTION/DELEGATED assumes an
   open item's owner is Josh or Trade (true of every open deficiency in
   current data); Unassigned+open falls back to DELEGATED since nothing in
   the 5-value spec models "nobody assigned yet". */
function unifiedTaskStatus(d){
  if(d.status === 'Done') return 'DONE';
  if(d.status === 'WAIT') return 'WAITING';
  if(d.owner === 'Josh') return 'MY_ACTION';
  return 'DELEGATED';
}

async function setDefVerifier(defId, verifier){
  const d = state.defs.find(x=>x.id===defId);
  if(!d) return;
  d.verifier = verifier || null;
  await sset('defs', state.defs);
}
async function setDefFollowUpDate(defId, date){
  const d = state.defs.find(x=>x.id===defId);
  if(!d) return;
  d.followUpDate = date || null;
  await sset('defs', state.defs);
}
async function markDefStarted(defId){
  const d = state.defs.find(x=>x.id===defId);
  if(!d || d.startedAt) return;
  d.startedAt = new Date().toISOString();
  await sset('defs', state.defs);
}
async function addDefNote(defId, text){
  const d = state.defs.find(x=>x.id===defId);
  if(!d || !text || !text.trim()) return;
  d.notes = d.notes || [];
  d.notes.push({ts: new Date().toISOString(), text: text.trim()});
  await sset('defs', state.defs);
}

const CHECKLIST_MATCH_UPDATES = {
  'Pre-Cribbing': {matchPhase:'form footings', offsetDays:2},
  'Pre-Excavation': {matchPhase:'excavation', offsetDays:2},
  'Pre-Undergrounds': {matchPhase:'pour walls', offsetDays:2},
  'Pre-Backfill': {matchPhase:'backfill', offsetDays:2},
  'Pre-Framing': {matchPhase:'backfill', offsetDays:2},
  'FRAME CHECK: Pre-IPD': {matchPhase:'framing', offsetDays:2},
  'FRAME CHECK: Exterior': {matchPhase:'framing', offsetDays:2},
  'FRAME CHECK: ALL Rooms': {matchPhase:'framing', offsetDays:2},
  'FRAME CHECK: Garage': {matchPhase:'framing', offsetDays:2},
  'FRAME CHECK: Powder Room/Bathrooms': {matchPhase:'framing', offsetDays:2},
  'FRAME CHECK: Kitchen': {matchPhase:'framing', offsetDays:2},
  'FRAME CHECK: Laundry': {matchPhase:'framing', offsetDays:2},
  'FRAME CHECK: Stairs': {matchPhase:'framing', offsetDays:2},
  'FRAME CHECK: Living Room/Bedrooms': {matchPhase:'framing', offsetDays:2},
  'FRAME CHECK: Mechanical Room': {matchPhase:'framing', offsetDays:2},
  'FRAME CHECK: Decks/Porches': {matchPhase:'framing', offsetDays:2},
  "FRAME CHECK: Post-Rough-In's Backframing": {matchPhase:'hvac rough in', offsetDays:2},
  'Pre-Rough-ins': {matchPhase:'framing', offsetDays:2},
  'Pre-HVAC rough-in': {matchPhase:'plumbing rough in', offsetDays:2},
  'Spray Paint': {matchPhase:'framing', offsetDays:2},
  'Pre-rough city inspections': {matchPhase:'fire stopping', offsetDays:2},
  'Pre-Insulation and Drywall': {matchPhase:'fire stopping', offsetDays:2},
  'Pre-Boarding': {matchPhase:'fire stopping', offsetDays:2},
  'Pre-Taping': {matchPhase:'boarding', offsetDays:2},
  'Pre-S1': {matchPhase:'prime', offsetDays:2},
  'Pre-OTR': {matchPhase:'floor qc', offsetDays:2},
  'Pre-Flooring': {matchPhase:'paint 1st coat', offsetDays:2},
  'Pre-S2 Carpentry': {matchPhase:'floor qc', offsetDays:2},
  'Pre-Trade Finals': {matchPhase:'floor qc', offsetDays:2},
  'Pre-Final Inspection and Appliances': {matchPhase:'plumbing final', offsetDays:2},
  'Con Walk and Pre-Occupancy': {matchPhase:'construction walk through', offsetDays:2},
  'Possession': {matchPhase:'possession', offsetDays:2, exactMatch:true},
};
async function migrateChecklistMatchPhases(){
  let changed = false;
  for(const g of state.checklistGroups){
    const upd = CHECKLIST_MATCH_UPDATES[g.name];
    if(upd){
      if(g.matchPhase !== upd.matchPhase){ g.matchPhase = upd.matchPhase; changed = true; }
      if(g.offsetDays !== upd.offsetDays){ g.offsetDays = upd.offsetDays; changed = true; }
      if(!!g.exactMatch !== !!upd.exactMatch){ g.exactMatch = !!upd.exactMatch; changed = true; }
    }
    if(g.estimatedMinutes !== 20){ g.estimatedMinutes = 20; changed = true; }
  }
  if(changed) await sset('checklistGroups', state.checklistGroups);
}

/* Backfills itemStatus/itemPhotos/itemNotes on any walkthrough record
   created before the safety checklist rework (e.g. a bare "Start Today's
   Walkthrough" tap with no old-shaped hazards ever added), so it doesn't
   break under the new per-item structure. */
async function migrateSafetyWalkthroughShape(){
  let changed = false;
  for(const w of state.safetyWalkthroughs){
    if(!w.itemStatus){ w.itemStatus = {}; changed = true; }
    if(!w.itemPhotos){ w.itemPhotos = {}; changed = true; }
    if(!w.itemNotes){ w.itemNotes = {}; changed = true; }
  }
  if(changed) await sset('safetyWalkthroughs', state.safetyWalkthroughs);
}

/* One-time swap of the whole phase-checklist library: the old ~30 generic
   groups are replaced with the new schedule-item-linked set (145 groups,
   one per numbered schedule item, each with Blocker/QC sub-lists). Old
   group instances are dropped entirely rather than migrated — their item
   ids don't correspond to anything in the new lists, so there's nothing
   meaningful to carry forward. Runs once, gated by the flag below. */
async function migratePhaseChecklistRewrite_v1(){
  const done = await sget('migrated_phase_checklist_v1', false);
  if(done) return;
  state.checklistGroups = PHASE_CHECKLIST_SEED.slice();
  state.groupInstances = [];
  for(const u of state.units){
    if(u.active){
      for(const g of state.checklistGroups){ state.groupInstances.push(makeGroupInstance(u.id, g.id)); }
    }
  }
  await sset('checklistGroups', state.checklistGroups);
  await sset('groupInstances', state.groupInstances);
  await sset('migrated_phase_checklist_v1', true);
}

/* "Possession" is a common enough substring that it also matches other
   schedule items (e.g. a "Pre-Possession Walkthrough" entry), and since
   groupDueDate() takes the EARLIEST matching finish date across all matches,
   an unrelated earlier-dated entry can make #143's checklist look overdue
   well before the unit has actually reached possession. Switches it to an
   exact subject match, same fix already used for this exact word in the old
   checklist system. */
async function migratePossessionExactMatch_v1(){
  const done = await sget('migrated_possession_exact_match_v1', false);
  if(done) return;
  const g = state.checklistGroups.find(x=>x.num==='143');
  if(g && !g.exactMatch){ g.exactMatch = true; await sset('checklistGroups', state.checklistGroups); }
  await sset('migrated_possession_exact_match_v1', true);
}

/* One-per-schedule-item checklists (145 groups, each with its own QC list)
   proved impossible to keep up with, so this wipes the whole library back
   to empty ahead of Josh re-uploading a smaller, broader set of groups with
   his own item-to-schedule-item mapping. Group instances go with it - same
   as the rewrite this undoes, there's nothing meaningful to carry forward
   once the groups themselves are gone. Runs once, gated by the flag below. */
async function migrateClearPhaseChecklists_v1(){
  const done = await sget('migrated_clear_phase_checklists_v1', false);
  if(done) return;
  state.checklistGroups = [];
  state.groupInstances = [];
  await sset('checklistGroups', state.checklistGroups);
  await sset('groupInstances', state.groupInstances);
  await sset('migrated_clear_phase_checklists_v1', true);
}

/* The original master/instances "Ad-hoc Checklist" (2 generic seed items -
   Backing/Blocking Verification, Pre-Drywall Backing Re-Check - cloned onto
   every unit at initial setup) predates the real phase-checklist rebuild
   above and was never replaced with real content; it just kept showing the
   same placeholder pair on every Unit Detail page. Clears the data only -
   the Checklist Master tab (addMasterItem/openMasterModal) stays fully
   functional for a real item added later. Runs once, gated below. */
async function migrateClearLegacyMasterChecklist_v1(){
  const done = await sget('migrated_clear_legacy_master_checklist_v1', false);
  if(done) return;
  state.master = [];
  state.instances = [];
  await sset('master', state.master);
  await sset('instances', state.instances);
  await sset('migrated_clear_legacy_master_checklist_v1', true);
}

/* Every checklistGroups entry needs a starting version number and a v1
   snapshot in checklistVersions before the QC Phase Check system can
   reason about "the version in use" at all - groups created before this
   feature existed have neither. Runs once, gated by the flag below;
   anything seeded fresh after this point already carries version:1 from
   PHASE_CHECKLIST_SEED's own shape (see migratePhaseChecklistByPhaseSeed_v1
   above), so this only ever touches groups missing it. */
async function migrateChecklistGroupVersions_v1(){
  const done = await sget('migrated_checklist_group_versions_v1', false);
  if(done) return;
  let changed = false;
  for(const g of state.checklistGroups){
    if(!g.version){
      g.version = 1;
      state.checklistVersions.push({
        id: uid(), groupId: g.id, versionNumber: 1, createdDate: todayISO(),
        items: g.items.map(it=>({...it})),
        reason: 'Initial checklist version.',
        originatingInspectionId: null
      });
      changed = true;
    }
  }
  if(changed){
    await sset('checklistGroups', state.checklistGroups);
    await sset('checklistVersions', state.checklistVersions);
  }
  await sset('migrated_checklist_group_versions_v1', true);
}

/* Small content patch to the already-shipped ROUGH-IN QC group (same
   "small patch migration" pattern migratePhaseChecklistByPhaseSeed_v1's own
   comment describes) - adds 3 foam/smoke-sealing checks Josh asked for
   directly, without going through the in-field QC-discovery review flow
   (finishQcInspection) those also feed into, since these aren't something
   discovered during a round - they're just new permanent checklist content.
   Still goes through the same "controlled checklist evolution" bookkeeping
   that flow uses (version bump + a checklistVersions history entry), so
   the QC History view for this group shows this addition same as any
   other, and every past inspection's own frozen snapshot stays untouched.
   Matched by group id, falling back to name match in case the id ever
   changes; does nothing if the group isn't found, and skips re-adding any
   item whose text is already present (belt-and-suspenders alongside the
   migration flag itself). */
async function migrateRoughInFoamSealingItems_v1(){
  const done = await sget('migrated_rough_in_foam_sealing_items_v1', false);
  if(done) return;
  const g = state.checklistGroups.find(x=>x.id==='pcg_rough_in_qc') || state.checklistGroups.find(x=>x.name==='ROUGH-IN QC');
  if(!g){ await sset('migrated_rough_in_foam_sealing_items_v1', true); return; }
  // Each entry's `old` wording is what this migration originally shipped;
  // `new` is the shorter wording it was reworded to shortly after (see
  // migrateRoughInFoamSealingReword_v1 below) - checked here too so a
  // brand-new install, seeded straight from the already-reworded
  // PHASE_CHECKLIST_SEED, doesn't get a duplicate "old" item added here
  // only to be renamed on top of the one the seed already provided.
  const items = [
    { old: 'electricians tuck-taped all wire penetrations through drywall in mechanical rooms, from the poly side (not the drywall side) — all other rough-in penetrations through mechanical rooms to receive 2-pound foam and thermal treatment', new: 'all IPD drywall damage is fixed and/or tuck taped' },
    { old: 'HVAC cut drywall and poly as tightly as possible around ducting and plenums, to make it easier for Wescan to apply 2-pound foam to penetrations above the garage drop ceiling', new: 'HVAC cuts IPD as tight to plenums as possible' },
    { old: 'electrical wiring kept tight to the drop ceiling at panel locations and secured in place, to make smoke sealing easier', new: 'electricians secure drop ceiling wires' },
  ];
  const existingTexts = new Set(g.items.map(it=>it.text));
  const added = [];
  for(const {old, new: newText} of items){
    if(existingTexts.has(old) || existingTexts.has(newText)) continue;
    const newItem = {id:uid(), text: old, subgroup:'QC'};
    g.items.push(newItem);
    added.push(newItem);
  }
  if(added.length){
    g.version = (g.version||1) + 1;
    state.checklistVersions.push({
      id: uid(), groupId: g.id, versionNumber: g.version, createdDate: todayISO(),
      items: g.items.map(it=>({...it})),
      reason: `Added ${added.length} rough-in foam/smoke-sealing item${added.length===1?'':'s'}: ${added.map(it=>it.text).join(' · ')}`,
      originatingInspectionId: null
    });
    await sset('checklistGroups', state.checklistGroups);
    await sset('checklistVersions', state.checklistVersions);
  }
  await sset('migrated_rough_in_foam_sealing_items_v1', true);
}

/* Reword-only follow-up to the migration above - the original wording
   shipped before Josh asked for it to be shortened to match this
   checklist's terse style. Matches each item by its OLD exact text and
   swaps in the new wording (same technical content, just shorter); does
   nothing to an item whose text has already been hand-edited away from
   the original (so this can never clobber a later manual edit), and does
   nothing at all if the items were never added in the first place (e.g. a
   fresh install seeded straight from the new wording). Still goes through
   the same version-bump + checklistVersions history bookkeeping a wording
   change made via the QC-discovery MERGED path already gets. */
async function migrateRoughInFoamSealingReword_v1(){
  const done = await sget('migrated_rough_in_foam_sealing_reword_v1', false);
  if(done) return;
  const g = state.checklistGroups.find(x=>x.id==='pcg_rough_in_qc') || state.checklistGroups.find(x=>x.name==='ROUGH-IN QC');
  if(!g){ await sset('migrated_rough_in_foam_sealing_reword_v1', true); return; }
  const renames = [
    { old: 'electricians tuck-taped all wire penetrations through drywall in mechanical rooms, from the poly side (not the drywall side) — all other rough-in penetrations through mechanical rooms to receive 2-pound foam and thermal treatment', new: 'all IPD drywall damage is fixed and/or tuck taped' },
    { old: 'HVAC cut drywall and poly as tightly as possible around ducting and plenums, to make it easier for Wescan to apply 2-pound foam to penetrations above the garage drop ceiling', new: 'HVAC cuts IPD as tight to plenums as possible' },
    { old: 'electrical wiring kept tight to the drop ceiling at panel locations and secured in place, to make smoke sealing easier', new: 'electricians secure drop ceiling wires' },
  ];
  const renamed = [];
  for(const {old, new: newText} of renames){
    const item = g.items.find(it=>it.text===old);
    if(!item) continue;
    item.text = newText;
    renamed.push({old, new: newText});
  }
  if(renamed.length){
    g.version = (g.version||1) + 1;
    state.checklistVersions.push({
      id: uid(), groupId: g.id, versionNumber: g.version, createdDate: todayISO(),
      items: g.items.map(it=>({...it})),
      reason: `Reworded ${renamed.length} rough-in item${renamed.length===1?'':'s'} for brevity: ${renamed.map(r=>`"${r.old}" → "${r.new}"`).join(' · ')}`,
      originatingInspectionId: null
    });
    await sset('checklistGroups', state.checklistGroups);
    await sset('checklistVersions', state.checklistVersions);
  }
  await sset('migrated_rough_in_foam_sealing_reword_v1', true);
}

/* Removes a specific near-duplicate: Josh added "IPD damage is fixed
   and/or tuck taped" directly via a connected chat (a real test of
   chat-safe writes), believing at the time it would only apply to one
   unit - checklistGroups has no per-unit scoping at all, so it was
   already live on every unit's ROUGH-IN QC. He then asked for the item
   below (migrateRoughInFoamSealingReword_v1 above) to cover the same
   ground with the exact wording he wanted, so this one-time cleanup
   removes the exact earlier text rather than leaving both sitting in the
   list together. Matches by exact text only, so it can never remove
   anything Josh has since hand-edited into something else. */
async function migrateRemoveDuplicateIpdItem_v1(){
  const done = await sget('migrated_remove_duplicate_ipd_item_v1', false);
  if(done) return;
  const g = state.checklistGroups.find(x=>x.id==='pcg_rough_in_qc') || state.checklistGroups.find(x=>x.name==='ROUGH-IN QC');
  if(!g){ await sset('migrated_remove_duplicate_ipd_item_v1', true); return; }
  const dupeText = 'IPD damage is fixed and/or tuck taped';
  const before = g.items.length;
  g.items = g.items.filter(it=>it.text!==dupeText);
  if(g.items.length < before){
    g.version = (g.version||1) + 1;
    state.checklistVersions.push({
      id: uid(), groupId: g.id, versionNumber: g.version, createdDate: todayISO(),
      items: g.items.map(it=>({...it})),
      reason: `Removed "${dupeText}" - a manually-added near-duplicate of the reworded rough-in item`,
      originatingInspectionId: null
    });
    await sset('checklistGroups', state.checklistGroups);
    await sset('checklistVersions', state.checklistVersions);
  }
  await sset('migrated_remove_duplicate_ipd_item_v1', true);
}

/* ---------- Playbook engine ---------- */

/* One-time structural change to phaseSequence (the live, chat-maintained
   phase list) - inserts the five rough-in phases Josh asked for directly
   after "Roofing" and before the existing "Firestopping" entry, which is
   left exactly where it already sits. Case-insensitive duplicate check so
   a phase a chat already added isn't doubled up; whichever of the five are
   genuinely missing are inserted together right after Roofing (or at the
   end if Roofing itself isn't found, which shouldn't happen on real data).
   Also seeds a default 3-day phaseDurations entry for each of the five,
   same as migratePlaybookSeed_v1 below does for every other linear phase,
   so projection has something to work with the moment a unit reaches one. */
async function migrateAddRoughInPhasesToSequence_v1(){
  const done = await sget('migrated_phase_sequence_roughins_v1', false);
  if(done) return;
  const toInsert = ['IPD','Plumbing Rough-in','HVAC Rough-in','Gas Rough-in','Electrical Rough-in'];
  const seq = Array.isArray(state.phaseSequence) ? state.phaseSequence.slice() : [];
  const lowerSet = new Set(seq.map(p=>String(p).toLowerCase()));
  const missing = toInsert.filter(p=>!lowerSet.has(p.toLowerCase()));
  if(missing.length){
    const roofingIdx = seq.findIndex(p=>String(p).toLowerCase()==='roofing');
    const insertAt = roofingIdx>=0 ? roofingIdx+1 : seq.length;
    seq.splice(insertAt, 0, ...missing);
    state.phaseSequence = seq;
    await sset('phaseSequence', state.phaseSequence);
  }
  for(const p of toInsert){
    if(state.phaseDurations[p]===undefined) state.phaseDurations[p] = 3;
  }
  await sset('phaseDurations', state.phaseDurations);
  await sset('migrated_phase_sequence_roughins_v1', true);
}

/* phaseSequence entries from "Possession" backward are the linear build
   track the projection engine runs over; everything after Possession
   (Siding, Exterior Stone, ... Rough Grading and Parging per the spec) is
   the parallel exterior track, which runs alongside the linear track
   rather than after it and is deliberately excluded here. Falls back to
   the full list if "Possession" isn't found, so nothing silently breaks
   if that entry is ever renamed via a connected chat. */
function playbookLinearPhases(){
  const seq = Array.isArray(state.phaseSequence) ? state.phaseSequence.filter(p=>typeof p==='string' && p.trim()) : [];
  const idx = seq.findIndex(p=>p.trim().toLowerCase()==='possession');
  return idx>=0 ? seq.slice(0, idx+1) : seq.slice();
}

/* One-time seed of the playbook rule library from PLAYBOOK_SEED (above),
   plus a starting 3-day phaseDurations default for every phase in the
   linear track - Josh tunes individual durations afterward from the
   Playbook editor or a connected chat; this never overwrites a duration
   already set (by this migration's own earlier run, or by Josh/chat).
   Must run after migrateAddRoughInPhasesToSequence_v1 so the five new
   rough-in phases are already in phaseSequence and get a default too. */
async function migratePlaybookSeed_v1(){
  const done = await sget('migrated_playbook_seed_v1', false);
  if(done) return;
  if(!Array.isArray(state.playbook) || state.playbook.length===0){
    state.playbook = PLAYBOOK_SEED.map(r=>({...r}));
    await sset('playbook', state.playbook);
  }
  let changed = false;
  for(const phase of playbookLinearPhases()){
    if(state.phaseDurations[phase]===undefined){ state.phaseDurations[phase] = 3; changed = true; }
  }
  if(changed) await sset('phaseDurations', state.phaseDurations);
  await sset('migrated_playbook_seed_v1', true);
}

/* Fills in the real numbers Josh gave for the three rules that launched
   with a `needsInput` placeholder (seeded before he had them): the
   cribber's over-dig clearance (24"), the real sewer-inspection lead
   time (1-2 business days), and the real metal-roof duration (~10 days:
   3 prep + 4 base + 3 panel finish, vs ~7 for shingles). Matches each
   rule by id and only touches it if its text still equals the original
   placeholder wording, so anything Josh has since hand-edited himself is
   left alone. Clears needsInput/inputNote on whichever ones it updates -
   if he's already edited a rule himself, needsInput stays however he
   left it. Note: pb_009's real number is a per-unit Roofing phase
   duration override for metal-roof units, not a global default - this
   migration doesn't touch phaseDurations.Roofing, since that single flat
   value is shared by every unit regardless of roof type (same known
   limitation as the roofing/rough-in overlap note above). */
async function migratePlaybookFillInputs_v1(){
  const done = await sget('migrated_playbook_fill_inputs_v1', false);
  if(done) return;
  const fills = [
    {id:'pb_003', oldText:"Over-dig clearance meets cribber's requirement BEFORE excavator leaves site",
      newText:"Over-dig clearance is at least 24\" before excavator leaves site (cribber's requirement)"},
    {id:'pb_004', oldText:"Plumber + sewer line inspection booked so trench can be backfilled before cribbers start",
      newText:"Plumber + sewer line inspection booked (1-2 business day lead time) so trench can be backfilled before cribbers start"},
    {id:'pb_009', oldText:"If metal roof: get roofer's real duration and put it in the schedule (longer than shingles)",
      newText:"If metal roof: full roofing takes ~10 days (3 prep + 4 base + 3 panel finish) vs ~7 for shingles - set this unit's Roofing phase duration accordingly in the Playbook editor"},
  ];
  let changed = false;
  for(const fill of fills){
    const rule = state.playbook.find(r=>r.id===fill.id);
    if(!rule || rule.text!==fill.oldText) continue;
    rule.text = fill.newText;
    rule.needsInput = false;
    rule.inputNote = undefined;
    changed = true;
  }
  if(changed) await sset('playbook', state.playbook);
  await sset('migrated_playbook_fill_inputs_v1', true);
}

/* Backfills the two fields the Brief Tab Week View needs on every existing
   def, same one-time pattern as every other schema addition here -
   blockHour (which hour slot it's dropped into, if any) and isCall
   (whether it's a Calls-bucket item rather than a regular task). Both
   already behave correctly left undefined (every check below treats
   undefined the same as null/false), so this is purely for the "clean,
   readable JSON" convention Josh's connected chats rely on - not required
   for the app itself to work. */
async function migrateBriefWeekViewFields_v1(){
  const done = await sget('migrated_brief_week_view_fields_v1', false);
  if(done) return;
  let changed = false;
  for(const d of state.defs){
    if(d.blockHour===undefined){ d.blockHour = null; changed = true; }
    if(d.isCall===undefined){ d.isCall = false; changed = true; }
  }
  if(changed) await sset('defs', state.defs);
  await sset('migrated_brief_week_view_fields_v1', true);
}

/* ---------- Brief Tab Week View (time-blocking) ----------
   A manual, drag-and-drop layer on top of the existing Brief tab - the
   point is gathering real data on work patterns, not enforcing a
   schedule, so NOTHING here is auto-placed or auto-reshuffled. That's a
   deliberate split from computeJoshDayPlan()'s own forecasted placement
   (used by Suggested Plan/capacity elsewhere): this view never reads or
   writes through that engine, and an item's day here is only ever its
   real dueDate or a deliberate plannedDate pin Josh set himself - the two
   views can legitimately disagree about where a flexible item "is" until
   Josh actually drags it here, at which point plannedDate is set and the
   cap engine honors that same pin too (it already did, for the capacity
   cascade tool - see pushDefToNextBusinessDay above). */

const WEEK_VIEW_START_HOUR = 7;
const WEEK_VIEW_END_HOUR = 15; // last row's start hour (3-4pm)

/* Mon..Sun (7 ISO dates) for the week containing anchorISO - same
   Monday-first math as currentWeekRange() above, generalized to any
   anchor date instead of always "this week." */
function weekDatesFor(anchorISO){
  const dow = new Date(anchorISO+'T00:00:00').getDay(); // 0=Sun..6=Sat
  const mondayOffset = dow===0 ? -6 : 1-dow;
  const weekStart = addDays(anchorISO, mondayOffset);
  const dates = [];
  for(let i=0;i<7;i++) dates.push(addDays(weekStart, i));
  return dates;
}

/* A regular (non-call) item's day in the Week View - see the header
   comment above for why this is deliberately NOT the cap engine's
   forecasted day. */
function weekViewEffectiveDay(d){
  return d.plannedDate || d.dueDate || null;
}

/* Every open, non-call item (any owner) whose effective day is `day`,
   split into placed (has a blockHour, shows in a grid cell) and
   unscheduled (shows in that day's tray). */
function weekViewItemsForDay(day){
  const items = state.defs.filter(d=>
    d.status!=='Done' && !d.isCall && isUnitActiveByLocation(d.location) && weekViewEffectiveDay(d)===day
  );
  const placed = items.filter(d=>d.blockHour!=null).sort((a,b)=>a.blockHour-b.blockHour);
  const unscheduled = items.filter(d=>d.blockHour==null);
  return {placed, unscheduled};
}

/* Every open call for `day`, oldest-added first so the bucket's order
   stays stable as calls get checked off rather than reshuffling. */
function weekViewCallsForDay(day){
  return state.defs.filter(d=>d.isCall && d.status!=='Done' && weekViewEffectiveDay(d)===day)
    .sort((a,b)=>(a.createdDate||'').localeCompare(b.createdDate||''));
}

/* Where day's whole Calls bucket currently sits - shared by every call
   that day (one bucket placement, not one per call), per the spec's "the
   bucket itself can be dropped into a time slot." */
function weekViewCallBucketHour(day){
  const h = state.callBucketHours && state.callBucketHours[day];
  return (h===undefined || h===null) ? null : h;
}

/* bump = moved later the same day; push = moved to a different day; null
   = moved earlier the same day - logged either way, but not one of the
   two named patterns Josh asked to track counts for. */
function weekViewMoveKind(fromDay, fromHour, toDay, toHour){
  if(fromDay !== toDay) return 'push';
  if(fromHour!=null && toHour!=null && toHour > fromHour) return 'bump';
  return null;
}

/* Append-only log of every Week View placement/move/completion, kept in
   its own app_data key rather than folded into `defs` - a growing history
   of moves would otherwise bloat the one blob every tab reads on every
   load. Judgment call per the spec's own "use your judgment, tell me what
   you chose" - documented in CHANGELOG-brief-week-view.md. */
async function logTimeBlockEvent(itemId, action, from, to){
  state.timeBlockLog.push({
    id: uid(), itemId, action,
    from: from || null, to: to || null,
    moveKind: (from && to) ? weekViewMoveKind(from.day, from.hour, to.day, to.hour) : null,
    timestamp: new Date().toISOString()
  });
  await sset('timeBlockLog', state.timeBlockLog);
}

/* The single entry point every Week View drag of a regular item goes
   through, so the state change and its log entry can never drift apart.
   hour:null drops it back into the day's unscheduled tray. */
async function placeWeekViewItem(defId, day, hour){
  const d = state.defs.find(x=>x.id===defId);
  if(!d) return;
  const fromDay = weekViewEffectiveDay(d);
  const fromHour = d.blockHour; // may be null - it can have a day (its dueDate) while still sitting in the tray
  const everLogged = state.timeBlockLog.some(e=>e.itemId===defId);
  d.plannedDate = day;
  d.blockHour = hour;
  await sset('defs', state.defs);
  await logTimeBlockEvent(defId, everLogged ? 'moved' : 'placed',
    everLogged ? {day:fromDay, hour:fromHour} : null,
    {day, hour});
}

/* Calls never change day by dragging (a call's day is just whichever
   day's bucket it was added to) - only the bucket's hour, within its own
   day, is draggable. See CHANGELOG-brief-week-view.md for why. */
async function placeWeekViewCallBucket(day, hour){
  const itemId = 'calls:'+day;
  const fromHour = weekViewCallBucketHour(day);
  const everLogged = state.timeBlockLog.some(e=>e.itemId===itemId);
  state.callBucketHours[day] = hour;
  await sset('callBucketHours', state.callBucketHours);
  await logTimeBlockEvent(itemId, everLogged ? 'moved' : 'placed',
    everLogged ? {day, hour:fromHour} : null,
    {day, hour});
}

/* A new Calls-bucket item - shaped like a quick, flexible, Josh-owned def
   (so it rides every existing mechanism for free: cap exemption, chat-safe
   writes, Mark Done) with isCall:true as the only thing that routes it
   into the bucket instead of the regular tray/grid. */
async function addCall(day, text){
  const newDef = {
    id: uid(), location:'', description: text, owner:'Josh',
    dueDate: day, dueType:'flexible', priority:'Medium', category:'Construction',
    isCall: true, effortTier:'quick', estimatedMinutes:10,
    status:'DO', pushCount:0, deferCount:0, pushReason:'', createdDate: todayISO(),
    completedDate:null, verifier:null, followUpDate:null, startedAt:null,
    plannedDate: day, blockHour: null, notes: []
  };
  state.defs.push(newDef);
  await sset('defs', state.defs);
  return newDef;
}

/* Basic aggregates over timeBlockLog for the Patterns view - per the
   spec's own "can be basic, a list/table is fine." mostPushed resolves
   back to each item's current description (or a placeholder if it's since
   been deleted) so the list is readable, not just a wall of ids. */
function weekViewPatterns(){
  const log = state.timeBlockLog || [];
  const pushCounts = {}, bumpCounts = {};
  let totalBumps = 0, totalPushes = 0;
  const completionByHour = {};
  for(const e of log){
    if(e.action==='moved' || e.action==='placed'){
      if(e.moveKind==='push'){ pushCounts[e.itemId] = (pushCounts[e.itemId]||0)+1; totalPushes++; }
      else if(e.moveKind==='bump'){ bumpCounts[e.itemId] = (bumpCounts[e.itemId]||0)+1; totalBumps++; }
    }
    if(e.action==='completed' && e.to && e.to.hour!=null){
      completionByHour[e.to.hour] = (completionByHour[e.to.hour]||0)+1;
    }
  }
  const describeItem = (itemId)=>{
    if(itemId.startsWith('calls:')) return 'Calls bucket — ' + fmtDate(itemId.slice(6));
    const d = state.defs.find(x=>x.id===itemId);
    return d ? d.description : '(item since deleted)';
  };
  const mostPushed = Object.entries(pushCounts)
    .map(([itemId,count])=>({itemId, count, description: describeItem(itemId)}))
    .sort((a,b)=>b.count-a.count).slice(0,10);
  const mostBumped = Object.entries(bumpCounts)
    .map(([itemId,count])=>({itemId, count, description: describeItem(itemId)}))
    .sort((a,b)=>b.count-a.count).slice(0,10);
  const completionByHourArr = [];
  for(let h=WEEK_VIEW_START_HOUR; h<=WEEK_VIEW_END_HOUR; h++) completionByHourArr.push({hour:h, count: completionByHour[h]||0});
  return {mostPushed, mostBumped, completionByHourArr, totalBumps, totalPushes};
}

/* Projects a unit's remaining linear-track phases forward from its
   logged ctEnd, using phaseDurations + playbookSettings.bufferDays.
   Calendar days only in v1 - no weekend-skipping (a later option, see
   README change log). Returns null if the unit's currentPhase isn't in
   the linear track (exterior-track or unrecognized phases aren't
   projectable) or ctEnd isn't set yet (nothing to project from). The
   first entry is the unit's own current phase, end-dated at its real
   ctEnd rather than a guess; every entry after that is a projection. */
function projectUnitPhases(unit){
  if(!unit || !unit.ctEnd) return null;
  const linear = playbookLinearPhases();
  const idx = linear.findIndex(p=>p.toLowerCase()===String(unit.currentPhase||'').trim().toLowerCase());
  if(idx<0) return null;
  const bufferDays = (state.playbookSettings && state.playbookSettings.bufferDays) || 0;
  const out = [{phase: linear[idx], start: null, end: unit.ctEnd}];
  let prevEnd = unit.ctEnd;
  for(let i=idx+1; i<linear.length; i++){
    const phase = linear[i];
    const duration = (state.phaseDurations && state.phaseDurations[phase]) || 3;
    const start = addDays(prevEnd, bufferDays);
    const end = addDays(start, duration);
    out.push({phase, start, end});
    prevEnd = end;
  }
  return out;
}

/* season is checked against the anchor date's own month (not today's) -
   a rule anchored three months out in winter should fire as a winter
   rule even if today is mid-summer. */
function playbookRuleSeasonMatches(rule, anchorDate){
  if(!rule.season || rule.season==='all') return true;
  const month = Number(anchorDate.slice(5,7));
  const winterMonths = (state.playbookSettings && state.playbookSettings.winterMonths) || [11,12,1,2,3];
  const isWinter = winterMonths.includes(month);
  return rule.season==='winter' ? isWinter : !isWinter;
}
function playbookRuleProjectMatches(rule, unit){
  if(!Array.isArray(rule.projects) || rule.projects.includes('all')) return true;
  return rule.projects.includes(unit.project);
}
function playbookPriorityFromCost(cost){
  return cost==='high' ? 'High' : cost==='low' ? 'Low' : 'Medium';
}
function playbookDueType(rule){
  return (rule.gate || rule.cost==='high') ? 'fixed' : 'flexible';
}

/* One task per (ruleId, unitId), matched via the task's own source field
   rather than description text so Josh can freely reword a fired task
   without breaking the link. Moves the due date of an existing OPEN task
   when ctEnd shifts the projection; never duplicates; never touches a
   task Josh has already marked Done. Returns true if state.defs changed,
   so the caller only writes to Supabase when something actually did. */
function upsertPlaybookTask(rule, unit, dueDate, late){
  const existing = state.defs.find(d=>d.source && d.source.ruleId===rule.id && d.source.unitId===unit.id);
  if(existing){
    if(existing.status==='Done') return false;
    if(existing.dueDate===dueDate) return false;
    existing.dueDate = dueDate;
    return true;
  }
  const noteParts = [];
  if(rule.hiddenBy) noteParts.push(`Covered by ${rule.hiddenBy}`);
  if(rule.chain) noteParts.push(`Chain: ${rule.chain}`);
  if(late) noteParts.push('Was due on an earlier date that already passed; moved to today');
  state.defs.push({
    id: uid(), location: unit.name, description: rule.text, category: 'Construction',
    owner: 'Josh', dueDate, dueType: playbookDueType(rule), priority: playbookPriorityFromCost(rule.cost),
    effortTier: 'quick', estimatedMinutes: 10,
    status: 'DO', pushCount: 0, deferCount: 0, pushReason: '', createdDate: todayISO(),
    verifier: null, followUpDate: null, startedAt: null,
    notes: noteParts.length ? [{ts: todayISO(), text: noteParts.join(' — '), source: 'playbook_engine'}] : [],
    source: { ruleId: rule.id, unitId: unit.id }
  });
  return true;
}

/* Shared by runPlaybookEngine (writes tasks) and the Look-Ahead screen's
   real + what-if views (read-only - takes a plain unit-shaped object, so
   a what-if preview can pass a cloned unit with a hypothetical ctEnd
   without touching state.units at all). Returns null if the unit can't be
   projected (see projectUnitPhases), else an array of
   {rule, dueDate, late} for every rule that fires within
   playbookSettings.lookaheadDays. A rule is eligible for a unit when its
   phase is strictly ahead of the unit's current phase, OR is the current
   phase itself with anchor:'end' (the one current-phase date we actually
   have — ctEnd; there's no stored "phase start" to anchor a current-
   phase 'start' rule to, so those are skipped until the unit moves into
   that phase for real). triggerDate = anchorDate + offsetDays, marked
   late (due today instead of the stale date) if it's already passed. */
function firePlaybookRulesForUnit(unit){
  const projection = projectUnitPhases(unit);
  if(!projection) return null;
  const linear = playbookLinearPhases();
  const currentIdx = linear.findIndex(p=>p.toLowerCase()===String(unit.currentPhase||'').trim().toLowerCase());
  if(currentIdx<0) return null;
  const settings = state.playbookSettings || {lookaheadDays:14, winterMonths:[11,12,1,2,3], bufferDays:0};
  const lookaheadDays = settings.lookaheadDays || 14;
  const today = todayISO();
  const horizon = addDays(today, lookaheadDays);
  const fired = [];
  for(const rule of state.playbook){
    if(!rule.active) continue;
    if(!playbookRuleProjectMatches(rule, unit)) continue;
    const ruleIdx = linear.findIndex(p=>p.toLowerCase()===String(rule.phase||'').trim().toLowerCase());
    if(ruleIdx<0) continue;
    const eligible = ruleIdx>currentIdx || (ruleIdx===currentIdx && rule.anchor==='end');
    if(!eligible) continue;
    const entry = projection.find(e=>e.phase.toLowerCase()===String(rule.phase).trim().toLowerCase());
    if(!entry) continue;
    const anchorDate = rule.anchor==='start' ? entry.start : entry.end;
    if(!anchorDate) continue;
    if(!playbookRuleSeasonMatches(rule, anchorDate)) continue;

    let triggerDate = addDays(anchorDate, rule.offsetDays||0);
    let late = false;
    if(triggerDate < today){ late = true; triggerDate = today; }
    if(triggerDate > horizon) continue;
    fired.push({ rule, dueDate: triggerDate, late });
  }
  return fired;
}

/* The engine's core run - called on app load and again whenever a unit's
   phase or ctEnd changes (see openRoundModal's save in render.js). Turns
   every rule firePlaybookRulesForUnit() returns, for every active unit,
   into a real task via upsertPlaybookTask. Entirely additive: deactivating
   a rule or a unit moving past its trigger never deletes or completes
   anything the engine already created — that stays Josh's own call. */
async function runPlaybookEngine(){
  let changed = false;
  for(const unit of state.units){
    if(!unit.active) continue;
    const fired = firePlaybookRulesForUnit(unit);
    if(!fired) continue;
    for(const {rule, dueDate, late} of fired){
      if(upsertPlaybookTask(rule, unit, dueDate, late)) changed = true;
    }
  }
  if(changed) await sset('defs', state.defs);
}

/* Buckets a unit's fired rules for the Look-Ahead screen (render.js):
   Book now (type book, plus every gate — these need action booked/
   confirmed, not just watched), Check before it's covered (has hiddenBy,
   sorted cost-first so the most consequential miss sorts to the top),
   Coming up (everything else in the lookahead window). A rule that's
   both type:'book'/gate AND has hiddenBy lands in Book now - matches the
   spec's bucket list order, most actionable first. Takes the same
   unit-shaped input as firePlaybookRulesForUnit, so it doubles as the
   what-if preview's bucketing with no extra code. */
function playbookBucketsForUnit(unit){
  const fired = firePlaybookRulesForUnit(unit);
  if(!fired) return null;
  const bookNow = [], checkBeforeCovered = [], comingUp = [];
  for(const f of fired){
    if(f.rule.type==='book' || f.rule.gate) bookNow.push(f);
    else if(f.rule.hiddenBy) checkBeforeCovered.push(f);
    else comingUp.push(f);
  }
  const costOrder = {high:0, medium:1, low:2};
  checkBeforeCovered.sort((a,b)=>(costOrder[a.rule.cost]??1)-(costOrder[b.rule.cost]??1));
  bookNow.sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
  comingUp.sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
  return {bookNow, checkBeforeCovered, comingUp};
}

/* Week-view hook (no UI yet) - exposes each active unit's projected
   phase transitions so a future planned-week-overload pass can flag two
   units hitting the same transition in the same week. Returns
   {unitId, unitName, phase, start, end} rows only for phases still ahead
   (skips the unit's own current-phase row, which isn't a transition). */
function playbookProjectedTransitions(){
  const rows = [];
  for(const unit of state.units){
    if(!unit.active) continue;
    const projection = projectUnitPhases(unit);
    if(!projection) continue;
    for(const entry of projection.slice(1)){
      rows.push({ unitId: unit.id, unitName: unit.name, phase: entry.phase, start: entry.start, end: entry.end });
    }
  }
  return rows;
}

/* Loads Josh's "By Phase" rebuild (22 broad QC groups, replacing the empty
   library the clear migration above left behind) and creates an instance of
   each on every active unit. Runs once, gated by the flag below - future
   schedule-item mappings for the still-unmapped groups are applied as small
   patch migrations (same pattern as migratePossessionExactMatch_v1) rather
   than by re-running this one. */
async function migratePhaseChecklistByPhaseSeed_v1(){
  const done = await sget('migrated_phase_checklist_byphase_v1', false);
  if(done) return;
  state.checklistGroups = PHASE_CHECKLIST_SEED.slice();
  state.groupInstances = [];
  for(const u of state.units){
    if(u.active){
      for(const g of state.checklistGroups){ state.groupInstances.push(makeGroupInstance(u.id, g.id)); }
    }
  }
  await sset('checklistGroups', state.checklistGroups);
  await sset('groupInstances', state.groupInstances);
  await sset('migrated_phase_checklist_byphase_v1', true);
}

function makeGroupInstance(unitId, groupId){
  return {id:uid(), unitId, groupId, itemStatus:{}, dueOverride:null, createdDate:todayISO()};
}
/* No longer computed from synced schedule finish dates - Josh tracks actual
   dates in another app and doesn't need this one re-syncing them. Phase
   checklists are surfaced by matching a unit's Current Phase (see
   currentPhaseChecklistGroup below) instead of a due date. dueOverrideGlobal
   (set on the group itself) and dueOverride (set per unit instance) still
   work if a specific date is ever wanted on a specific checklist. */
function groupDueDate(unitId, group){
  return group.dueOverrideGlobal || null;
}
/* Finds the checklist group whose matchPhase corresponds to a unit's
   currently-selected phase (Log Round's Current Phase dropdown, itself
   pulled from real schedule subjects — see scheduleSubjectOptions above),
   so that phase's checklist can be surfaced directly instead of making
   Josh hunt for it in the full group list. */
function currentPhaseChecklistGroup(u){
  if(!u.currentPhase || !u.currentPhase.trim()) return null;
  const phase = u.currentPhase.trim().toLowerCase();
  return state.checklistGroups.find(g => {
    if(!g.matchPhase || !g.matchPhase.trim()) return false;
    const mp = g.matchPhase.trim().toLowerCase();
    return g.exactMatch ? phase===mp : phase.includes(mp);
  }) || null;
}

function groupCompletion(inst, group){
  const total = group.items.length;
  const done = group.items.filter(it=>inst.itemStatus[it.id]).length;
  return {done, total};
}
function groupStatus(due, done, total){
  if(total>0 && done>=total) return 'done';
  if(!due) return 'open';
  const today = todayISO();
  if(due<today) return 'overdue';
  if(due===today) return 'today';
  return 'open';
}

/* ---------- QC Phase Check + Controlled Checklist Evolution ----------
   A deliberately separate system from the boolean itemStatus tracking
   above (groupInstances) - that tracks ongoing completion of a checklist
   across a unit's whole lifecycle, while this tracks one-time, repeatable
   QC audits (Pass/Issue/NA per item) plus "Discovered Items" noticed along
   the way that are NOT automatically added to the checklist. The checklist
   (state.checklistGroups) is meant to stay small and high-value; it only
   changes when a discovery is explicitly reviewed and approved as NEW or
   MERGED (see finishQcInspection below) - never automatically. */

/* One in-progress QC check per unit+group at a time - starting again while
   one is already open just resumes it instead of creating a duplicate. */
function qcInspectionInProgress(unitId, groupId){
  return state.qcInspections.find(q=>q.unitId===unitId && q.groupId===groupId && q.status==='in_progress') || null;
}

/* Freezes the checklist's current version + item wording onto the
   inspection record at the moment it starts, so a later checklist change
   (from THIS inspection's own review, or any other) can never retroactively
   alter what an already-performed inspection shows it was checked against. */
async function startQcInspection(unitId, groupId){
  const g = state.checklistGroups.find(x=>x.id===groupId);
  if(!g) return null;
  const existing = qcInspectionInProgress(unitId, groupId);
  if(existing) return existing;
  const inspection = {
    id: uid(), unitId, groupId, phaseName: g.name,
    checklistVersionNumber: g.version || 1,
    checklistSnapshot: g.items.map(it=>({...it})),
    startedAt: new Date().toISOString(),
    completedAt: null,
    itemResults: {}, itemNotes: {},
    discoveries: [],
    status: 'in_progress'
  };
  state.qcInspections.push(inspection);
  await sset('qcInspections', state.qcInspections);
  return inspection;
}

async function setQcItemResult(inspectionId, itemId, result){
  const insp = state.qcInspections.find(x=>x.id===inspectionId);
  if(!insp) return;
  insp.itemResults[itemId] = result;
  await sset('qcInspections', state.qcInspections);
}

async function setQcItemNote(inspectionId, itemId, note){
  const insp = state.qcInspections.find(x=>x.id===inspectionId);
  if(!insp) return;
  if(note) insp.itemNotes[itemId] = note; else delete insp.itemNotes[itemId];
  await sset('qcInspections', state.qcInspections);
}

/* A discovery is an observation, not a checklist change - decision stays
   null until the Finish-QC-Check review explicitly sets it. */
async function addQcDiscovery(inspectionId, discovery){
  const insp = state.qcInspections.find(x=>x.id===inspectionId);
  if(!insp) return null;
  const d = {
    id: uid(), description: discovery.description, photos: [],
    notes: discovery.notes || '', severity: discovery.severity || '',
    decision: null, mergedIntoItemId: null, createdItemId: null,
    reviewedAt: null, createdAt: new Date().toISOString()
  };
  insp.discoveries.push(d);
  await sset('qcInspections', state.qcInspections);
  return d;
}

async function removeQcDiscovery(inspectionId, discoveryId){
  const insp = state.qcInspections.find(x=>x.id===inspectionId);
  if(!insp) return;
  insp.discoveries = insp.discoveries.filter(d=>d.id!==discoveryId);
  await sset('qcInspections', state.qcInspections);
}

async function addQcDiscoveryPhoto(inspectionId, discoveryId, photoUrl){
  const insp = state.qcInspections.find(x=>x.id===inspectionId);
  if(!insp) return;
  const d = insp.discoveries.find(x=>x.id===discoveryId);
  if(!d) return;
  d.photos.push({id:uid(), photoUrl, createdAt:new Date().toISOString()});
  await sset('qcInspections', state.qcInspections);
}

async function removeQcDiscoveryPhoto(inspectionId, discoveryId, photoId){
  const insp = state.qcInspections.find(x=>x.id===inspectionId);
  if(!insp) return;
  const d = insp.discoveries.find(x=>x.id===discoveryId);
  if(!d) return;
  d.photos = d.photos.filter(p=>p.id!==photoId);
  await sset('qcInspections', state.qcInspections);
}

/* Applies every discovery's NEW/MERGED/REJECTED decision in one pass. Only
   NEW and MERGED touch the live checklist (state.checklistGroups); REJECTED
   leaves it untouched entirely - the discovery stays on the inspection
   record as history, never as a checklist item. If (and only if) at least
   one NEW/MERGED happened, the group's version number bumps and a new
   checklistVersions snapshot is recorded with a reason, so the next
   inspection on any unit picks up the change while every past inspection's
   own frozen checklistSnapshot stays exactly as it was. */
async function finishQcInspection(inspectionId, decisions){
  const insp = state.qcInspections.find(x=>x.id===inspectionId);
  if(!insp) return null;
  const g = state.checklistGroups.find(x=>x.id===insp.groupId);
  const changeReasons = [];
  for(const dec of decisions){
    const disc = insp.discoveries.find(d=>d.id===dec.discoveryId);
    if(!disc) continue;
    disc.decision = dec.decision;
    disc.reviewedAt = new Date().toISOString();
    if(dec.decision==='NEW' && g){
      const newItem = {id:uid(), text:dec.wording.trim(), subgroup: dec.subgroup || 'QC'};
      g.items.push(newItem);
      disc.createdItemId = newItem.id;
      changeReasons.push(`Added "${newItem.text}" from QC discovery: ${disc.description}`);
    } else if(dec.decision==='MERGED' && g){
      const target = g.items.find(it=>it.id===dec.mergeIntoItemId);
      if(target){
        const oldText = target.text;
        target.text = dec.wording.trim();
        disc.mergedIntoItemId = target.id;
        changeReasons.push(`Merged QC discovery "${disc.description}" into existing item (was: "${oldText}", now: "${target.text}")`);
      }
    }
  }
  if(changeReasons.length && g){
    g.version = (g.version||1) + 1;
    state.checklistVersions.push({
      id: uid(), groupId: g.id, versionNumber: g.version, createdDate: todayISO(),
      items: g.items.map(it=>({...it})),
      reason: changeReasons.join(' · '),
      originatingInspectionId: insp.id
    });
    await sset('checklistGroups', state.checklistGroups);
    await sset('checklistVersions', state.checklistVersions);
  }

  /* Syncs this inspection's Pass/Issue/N/A results onto the unit's
     ongoing completion checkboxes (groupInstances.itemStatus - the
     "Ongoing completion tracking" list on the unit's card, which is what
     groupStatus() actually reads to decide whether the card shows Done).
     Before this, finishing a QC Check didn't touch itemStatus at all, so
     Josh had to separately re-check every item's plain checkbox right
     after already marking it Pass/Issue/N/A here - the same list, done
     twice. Pass and N/A both count as "handled, nothing left to do here";
     Issue clears the checkbox even if it was previously checked, since a
     real problem was just found. An item this inspection never answered
     (skipped) is left exactly as it was - Finish shouldn't silently check
     off something nobody actually looked at. */
  const gi = state.groupInstances.find(x=>x.unitId===insp.unitId && x.groupId===insp.groupId);
  if(gi){
    let giChanged = false;
    for(const item of insp.checklistSnapshot){
      const result = insp.itemResults[item.id];
      if(!result) continue;
      const shouldBeChecked = (result==='pass' || result==='na');
      if(!!gi.itemStatus[item.id] !== shouldBeChecked){
        gi.itemStatus[item.id] = shouldBeChecked;
        giChanged = true;
      }
    }
    if(giChanged) await sset('groupInstances', state.groupInstances);
  }

  insp.completedAt = new Date().toISOString();
  insp.status = 'completed';
  await sset('qcInspections', state.qcInspections);
  return insp;
}

/* Lightweight, non-AI "related existing item" surfacing for the review
   screen - counts overlapping non-trivial words between the discovery's
   description and each checklist item's text, so a likely MERGE target is
   suggested without ever auto-deciding anything. */
function relatedChecklistItems(groupItems, discoveryText){
  const words = new Set((discoveryText||'').toLowerCase().split(/\W+/).filter(w=>w.length>3));
  if(words.size===0) return [];
  return groupItems
    .map(it=>{
      const itWords = (it.text||'').toLowerCase().split(/\W+/).filter(w=>w.length>3);
      const overlap = itWords.filter(w=>words.has(w)).length;
      return {it, overlap};
    })
    .filter(x=>x.overlap>0)
    .sort((a,b)=>b.overlap-a.overlap)
    .slice(0,3)
    .map(x=>x.it);
}

const PLAN_DEFAULT_ESTIMATE = 30;

/* Builds today's suggested plan: Josh-owned deficiencies + phase-check groups
   due today or overdue, sorted by due date then priority, capped at
   JOSH_DAILY_ITEM_CAP "real" items per computeJoshDayPlan() below. Trade-owned
   deficiencies never count against the cap — they're rounds follow-ups, not
   Josh's own task time. */
function buildSuggestedPlan(){
  const today = todayISO();
  const {week, conflicts} = computeJoshDayPlan();
  const todayResult = week[0];

  // Josh's own workload for today — counting (fixed or "30+ minutes"
  // flexible) items the cap engine placed today, plus quick items (always
  // shown, never capped). Both are shown identically (no quick/substantial
  // label in the queue itself — the defer-count badge and the Suggested
  // Plan header's own count are where that distinction surfaces), and
  // dragging one in the queue below works the same for either.
  const toScheduleItem = d => ({
    type:'def', due:d.dueDate, priority:d.priority||'Medium', category:d.category||'Construction',
    minutes: d.estimatedMinutes || PLAN_DEFAULT_ESTIMATE, ref:d
  });
  const selectedDefs = [...todayResult.countingItems, ...todayResult.quickItems].map(toScheduleItem);

  // Phase checks are never capped or deferrable — only Josh's own
  // deficiencies compete for his daily item cap, since a phase check isn't a
  // block of Josh's personal time the way his own deficiency is. They surface
  // by matching each active unit's Current Phase (set from round logging),
  // same as the Current Phase Checklist section in Unit Detail — not from a
  // due date, since Josh verifies actual schedule dates in another app.
  const phaseToday = [];
  for(const u of state.units){
    if(!u.active) continue;
    const g = currentPhaseChecklistGroup(u);
    if(!g) continue;
    const gi = state.groupInstances.find(x=>x.unitId===u.id && x.groupId===g.id);
    if(!gi) continue;
    const {done,total} = groupCompletion(gi, g);
    if(total>0 && done>=total) continue;
    const due = gi.dueOverride || groupDueDate(u.id, g);
    phaseToday.push({type:'phase', due, unit:u, group:g, groupInstance:gi});
  }

  const selected = [...selectedDefs, ...phaseToday].sort((a,b)=>(a.due||'').localeCompare(b.due||''));

  // Trade-owned deficiencies due today: never capped or ranked against Josh's
  // own items, but still worth surfacing so today's rounds/follow-ups are visible.
  const tradeToday = state.defs.filter(d=>d.status!=='Done' && d.owner==='Trade' && d.dueDate===today && isUnitActiveByLocation(d.location));

  return {selected, conflicts, tradeToday, counted: todayResult.countingItems.length, cap: todayResult.cap};
}

/* Items parked as WAITING/DELEGATED (or any open item) whose follow-up date
   has arrived — "time to check on this," not a deadline. Feeds the NOW
   section on Brief as a fallback when nothing is scheduled in today's
   Suggested Plan queue. Sorted the same way as the plan itself. */
function followUpsDue(){
  const today = todayISO();
  return state.defs
    .filter(d=>d.status!=='Done' && d.followUpDate && d.followUpDate<=today && isUnitActiveByLocation(d.location))
    .sort((a,b)=>
      (a.followUpDate||'').localeCompare(b.followUpDate||'')
      || (PRIORITY_ORDER[a.priority]??1)-(PRIORITY_ORDER[b.priority]??1)
      || (a.estimatedMinutes||PLAN_DEFAULT_ESTIMATE)-(b.estimatedMinutes||PLAN_DEFAULT_ESTIMATE)
    );
}

/* ---------- capacity planning (next 5 business days) ---------- */
function nextBusinessDay(iso){
  let d = addDays(iso, 1);
  let dow = new Date(d+'T00:00:00').getDay();
  while(dow===0 || dow===6){ d = addDays(d, 1); dow = new Date(d+'T00:00:00').getDay(); }
  return d;
}
/* Mon-Fri only, no weekends — starts on fromISO itself if it's a business
   day (rolls forward to Monday first if not), then walks forward count-1
   more business days. */
function businessDaysForward(fromISO, count){
  let d = fromISO;
  let dow = new Date(d+'T00:00:00').getDay();
  while(dow===0 || dow===6){ d = addDays(d, 1); dow = new Date(d+'T00:00:00').getDay(); }
  const days = [d];
  while(days.length < count){ d = nextBusinessDay(d); days.push(d); }
  return days;
}
/* Every business day from fromISO through untilISO, inclusive — both ends
   rolled forward off a weekend the same way computeWeekSchedule's
   dayIndexFor rolls a weekend dueDate onto the next business day, so a
   subtask spread always actually reaches the real (possibly-weekend) due
   date instead of stopping one business day short of it. */
function businessDaysUntil(fromISO, untilISO){
  let d = fromISO;
  let dow = new Date(d+'T00:00:00').getDay();
  while(dow===0 || dow===6){ d = addDays(d, 1); dow = new Date(d+'T00:00:00').getDay(); }
  let until = untilISO;
  let udow = new Date(until+'T00:00:00').getDay();
  while(udow===0 || udow===6){ until = addDays(until, 1); udow = new Date(until+'T00:00:00').getDay(); }
  const days = [d];
  while(days[days.length-1] < until){ d = nextBusinessDay(d); days.push(d); }
  return days;
}

const WEEK_SCHEDULE_SORT_KEY = (a,b)=>
  (a.dueDate||'').localeCompare(b.dueDate||'')
  || (CATEGORY_ORDER[a.category]??1)-(CATEGORY_ORDER[b.category]??1)
  || (PRIORITY_ORDER[a.priority]??1)-(PRIORITY_ORDER[b.priority]??1)
  || (a.estimatedMinutes||PLAN_DEFAULT_ESTIMATE)-(b.estimatedMinutes||PLAN_DEFAULT_ESTIMATE);

/* Josh's hard daily item cap — REPLACES the old minutes-based
   computeWeekSchedule() entirely for Josh-owned items (a deliberate
   architecture decision, not an addition: minutes-based capacity was
   retired for Josh's own items in favor of this count cap — see README
   for the full reasoning). Trade items were never part of either system
   and still aren't; this never applies to them.

   A "counting" item is Josh-owned, open, with a due date, and NOT tagged
   effortTier:'quick' — fixed or flexible makes no difference. Quick items
   (a verification, a follow-up email) are invisible to this cap entirely,
   no matter how many land on a day. Never more than JOSH_DAILY_ITEM_CAP
   counting items are treated as "fitting" a day by this engine's own
   placement logic.

   FIXED counting items always land on their real dueDate, full stop —
   this engine never moves a fixed item (same rule as always: the system
   doesn't auto-move fixed commitments). If Josh manually puts a 3rd fixed
   counting item on an already-capped day himself, that's visible (the day
   shows over cap) but never prevented or silently relocated.

   FLEXIBLE counting items: earliest-deadline-first (least slack gets
   first pick), placed on the EARLIEST day in [today, dueDate] that still
   has room under the cap. If NO day in the whole window has room, this is
   a real conflict — unlike the old minutes model's last-resort "force it
   on anyway," an unplaceable item is NOT crammed in or silently dropped;
   it's returned separately in `conflicts` for the UI to flag plainly, so
   Josh decides how to resolve it rather than the cap quietly breaking or
   the deadline quietly slipping.

   FLEXIBLE quick items are exempt and don't compete for a slot at all —
   always placed on the earliest day in their own window (today, if the
   window reaches that far), since there's no scarcity reason to delay
   something that was never going to count against anything.

   A manual plannedDate pin (the capacity-cascade push tool, or Josh's own
   "I'll do this on day X" deferred-item scheduling) is honored ahead of
   auto-placement for a counting flexible item, same precedent as the old
   engine — invalidated the same way plannedDate always has been (the
   item's own dueDate changing clears it). */
/* ---------- recurring Friday commitment (14-Day Look-Ahead Review) ----------
   A standing personal planning block, every Friday, no specific time — not a
   real deficiency at all (no row in state.defs), so there's nothing to edit,
   push, or have a dueDate changed on. Computed fresh every time
   computeJoshDayPlan() runs, the same "derived, not stored" pattern as
   dueStatus()/unifiedTaskStatus()/phase checks — the ONLY persisted state is
   which Fridays Josh has actually marked reviewed (fridayReviewCompletions,
   an array of ISO dates), so it can disappear once done.

   This is also why it never "carries over": computeJoshDayPlan() only ever
   looks at the forward business-day window starting today, so a Friday that
   passed without being marked reviewed simply stops being generated — there
   is no missed-task/backlog/overdue state for it to carry into the next
   week, by construction, not by any extra rollover-suppression logic.

   Tagged Quick (not Substantial) — it's a reminder for Josh, not one of his
   2 real daily items, so it never bumps a genuine task out of a Friday's
   cap slots. Seeded into quickItems, the same exempt bucket a Quick
   deficiency lands in. */
function isFriday(dateISO){
  return new Date(dateISO+'T00:00:00').getDay()===5;
}
function isFridayReviewDone(dateISO){
  return state.fridayReviewCompletions.includes(dateISO);
}
async function markFridayReviewDone(dateISO){
  if(isFridayReviewDone(dateISO)) return;
  state.fridayReviewCompletions.push(dateISO);
  await sset('fridayReviewCompletions', state.fridayReviewCompletions);
}
/* Shaped enough like a deficiency (description/owner/dueDate/effortTier/
   priority/category) to render through the existing card/row/tag helpers
   unchanged — `virtual:'fridayReview'` is the one flag everything else
   (edit-on-click, the cascade's push button) checks to leave it alone. */
function fridayReviewVirtualItem(dateISO){
  return {
    id: 'friday-review-'+dateISO, virtual: 'fridayReview',
    description: '14-Day Look-Ahead Review', location: '', owner: 'Josh',
    dueDate: dateISO, dueType: 'fixed', effortTier: 'quick', estimatedMinutes: 10,
    priority: 'Medium', category: 'Construction', status: 'DO', deferCount: 0,
  };
}

const JOSH_DAILY_ITEM_CAP = 2;
function computeJoshDayPlan(){
  const cap = JOSH_DAILY_ITEM_CAP;
  const days = businessDaysForward(todayISO(), 5);
  const lastDay = days[days.length-1];
  const openJosh = d => d.status!=='Done' && d.owner==='Josh' && d.dueDate && isUnitActiveByLocation(d.location);
  const dayIndexFor = (dueDate) => {
    for(let i=0; i<days.length; i++){ if(dueDate<=days[i]) return i; }
    return days.length-1;
  };
  const week = days.map(day => ({day, cap, countingItems:[], quickItems:[]}));
  const conflicts = [];

  // ---- recurring Friday review: Quick, so it never competes with the 2
  // real counting items for a cap slot ----
  days.forEach((day, idx) => {
    if(isFriday(day) && !isFridayReviewDone(day)) week[idx].quickItems.push(fridayReviewVirtualItem(day));
  });

  // ---- fixed: always lands on its real due date ----
  const fixedPool = state.defs.filter(d => openJosh(d) && d.dueDate<=lastDay && d.dueType!=='flexible');
  for(const item of fixedPool){
    const idx = dayIndexFor(item.dueDate);
    if(item.effortTier==='quick') week[idx].quickItems.push(item);
    else week[idx].countingItems.push(item);
  }

  // ---- flexible: earliest-deadline-first, earliest-day-under-cap ----
  // Included if the real due date falls in the window, OR a manual
  // plannedDate pin (a deliberate "I'll do this on day X" decision, from
  // the deferred-item scheduling flow or a capacity-cascade push) lands in
  // the window — otherwise a far-future item Josh explicitly pinned to a
  // near-term day would be invisible to this whole engine, pin and all,
  // until its real deadline eventually entered the window on its own.
  const flexPool = state.defs
    .filter(d => openJosh(d) && d.dueType==='flexible' && (d.dueDate<=lastDay || (d.plannedDate && days.includes(d.plannedDate))))
    .sort(WEEK_SCHEDULE_SORT_KEY);
  for(const item of flexPool){
    if(item.effortTier==='quick'){
      week[0].quickItems.push(item); // exempt from the cap - nothing to ration, front-load to today
      continue;
    }
    const windowEndIdx = dayIndexFor(item.dueDate);
    let placedIdx = -1;
    if(item.plannedDate){
      const pinnedIdx = days.indexOf(item.plannedDate);
      if(pinnedIdx!==-1 && pinnedIdx<=windowEndIdx) placedIdx = pinnedIdx;
    }
    if(placedIdx===-1){
      for(let i=0; i<=windowEndIdx; i++){
        if(week[i].countingItems.length < cap){ placedIdx = i; break; }
      }
    }
    if(placedIdx===-1){ conflicts.push(item); continue; } // no day in the window has room - a real conflict, not forced on anyway
    week[placedIdx].countingItems.push(item);
  }

  return {week, conflicts};
}

/* Thin wrapper over computeJoshDayPlan() for the Week Overload strip and
   Capacity section — both just need, per day, the item lists and the
   count against the cap, not the engine's own internal shape. */
function buildJoshDayCounts(){
  const {week} = computeJoshDayPlan();
  return week.map(d => ({
    day: d.day, cap: d.cap,
    items: [...d.countingItems, ...d.quickItems],
    countingCount: d.countingItems.length,
  }));
}

/* What's actually committed on a specific date, from Josh's perspective —
   the single source of truth behind the live "what's booked" preview
   shown while picking a due date. Prefers the real computed plan
   (computeJoshDayPlan()) when the date falls inside its 5-business-day
   window, since a flexible item can land on a day other than its own
   dueDate — a plain dueDate match would miss it. A date further out has
   no computed placement yet (the window doesn't reach that far), so
   falls back to a literal dueDate match there. excludeId leaves out the
   item currently being moved/created so it never counts against itself. */
function bookingsForDate(dueDate, excludeId){
  if(!dueDate) return {items:[], countingCount:0, cap:JOSH_DAILY_ITEM_CAP, inWindow:false};
  const {week} = computeJoshDayPlan();
  const row = week.find(w=>w.day===dueDate);
  if(row){
    const items = [...row.countingItems, ...row.quickItems].filter(it=>it.id!==excludeId);
    const countingCount = row.countingItems.filter(it=>it.id!==excludeId).length;
    return {items, countingCount, cap:row.cap, inWindow:true};
  }
  const items = state.defs.filter(d=>d.id!==excludeId && d.owner==='Josh' && d.dueDate===dueDate && d.status!=='Done');
  const countingCount = items.filter(d=>d.effortTier!=='quick').length;
  return {items, countingCount, cap:JOSH_DAILY_ITEM_CAP, inWindow:false};
}

/* What's LITERALLY dated for a specific day — for the manual capacity
   cascade tool (openCapacityCascadeModal) specifically, a different
   question from bookingsForDate()'s forecast-aware view above. The fixed
   cascade in the old minutes engine used to exclude an oversized fixed
   item from a day's count the moment the forecast's own sort decided
   something else should have that slot — wrong for a tool whose whole
   point is "what's actually sitting on this day so I can rebalance it."
   The new count-based engine above doesn't have that exclusion problem
   for fixed items (a fixed item always lands on its own day, full stop,
   never excluded) — this still does a literal dueDate match for fixed
   items rather than trusting the engine's own bucket, purely to stay
   robust to the engine being read fresh each call; flexible items and the
   recurring Friday review (never a real def, so a literal dueDate match
   can't find it) still need the engine's own computed placement
   (computeJoshDayPlan() already decides those). */
function literalDayBookings(day){
  const cap = JOSH_DAILY_ITEM_CAP;
  const openJosh = d => d.status!=='Done' && d.owner==='Josh' && isUnitActiveByLocation(d.location);
  const fixedHere = state.defs.filter(d => openJosh(d) && d.dueType!=='flexible' && d.dueDate===day);
  const {week} = computeJoshDayPlan();
  const row = week.find(w=>w.day===day);
  const otherHere = row ? [...row.countingItems, ...row.quickItems].filter(it=>it.dueType==='flexible' || it.virtual) : [];
  const items = [...fixedHere, ...otherHere];
  const countingCount = items.filter(it=>it.effortTier!=='quick').length;
  return {items, countingCount, cap};
}

/* Confirms a capacity push — manual, one item/one day at a time, never
   automatic (the system still never moves a fixed item on its own; this
   is Josh choosing to). Also the single increment point for deferCount
   (see js/render.js's other increment sites for the rest) — a push is
   always a defer, whichever item type it is.

   FIXED items: moves the real dueDate forward one business day, same as
   before this manual capacity-cascade tool existed (the Capacity
   section's own long-standing Push button already did exactly this).

   FLEXIBLE items have no separate "scheduled day" field —
   computeJoshDayPlan() picks one fresh on every render — so pushing one
   doesn't touch its real dueDate (that's the deadline, not where it
   landed) and instead pins it to toDay via plannedDate, the same "I'll
   actually do this on day X" field Josh's own deferred-item scheduling
   already uses. computeJoshDayPlan() honors a valid pin ahead of its
   normal auto-placement, invalidated the same way any plannedDate always
   is (the item's own dueDate changing clears it). The caller is
   responsible for warning first if toDay would exceed the item's dueDate
   — this function does not re-check that boundary itself. */
async function pushDefToNextBusinessDay(defId, fromDay, toDay){
  const d = state.defs.find(x=>x.id===defId);
  if(!d) return;
  d.deferCount = (d.deferCount||0)+1;
  if(d.dueType==='flexible'){
    d.pushReason = `capacity: manually scheduled for ${toDay} (was landing on ${fromDay}) — day was full`;
    d.plannedDate = toDay;
  } else {
    d.pushReason = `capacity: bumped from ${fromDay} to ${toDay} — day was full`;
    d.dueDate = toDay;
  }
  await sset('defs', state.defs);
}

/* ---------- subtask breakdown (no AI — Josh names/sizes them himself) ----------
   Prompted whenever a deficiency's estimate crosses 60 minutes (Add or
   Edit). Each subtask is a full standalone deficiency (own status/owner/
   due date/etc.), not a lightweight checklist-style sub-item, so it works
   with everything else in this file (Suggested Plan, capacity, follow-ups)
   without any special-casing. parentId is provenance only - nothing reads
   it yet. The parent is marked Done (no completedDate, since it wasn't
   actually completed, it was decomposed) so it drops out of every existing
   status!=='Done' filter with zero new call sites to touch; a note records
   what happened to it. */
/* One date per subtask (index i of N) whenever Josh didn't set one by
   hand — spread evenly across the business days from today through the
   parent's real due date, first subtask landing today, last landing on
   the due date itself, so breaking a task down still respects the
   deadline. This is exactly the "one piece per day, mental load spread
   out, rest of each day stays free for interruptions" workflow Josh
   described — deliberate placement, so every subtask created this way is
   dueType 'fixed' regardless of what the parent was: a flexible subtask
   would let the auto-scheduler re-clump them back together the moment a
   day has spare capacity, undoing the whole point of spreading them. */
function suggestSubtaskDueDates(parentDueDate, count){
  if(!parentDueDate || count<=0) return new Array(count).fill(null);
  if(count===1) return [parentDueDate];
  const window = businessDaysUntil(todayISO(), parentDueDate);
  return Array.from({length:count}, (_,i)=> window[Math.round(i*(window.length-1)/(count-1))]);
}

async function splitDefIntoSubtasks(defId, subtasks){
  const parent = state.defs.find(x=>x.id===defId);
  if(!parent || !subtasks.length) return [];
  const suggested = suggestSubtaskDueDates(parent.dueDate, subtasks.length);
  // Subtasks inherit the parent's owner, so only a Josh-owned parent's
  // subtasks get the Quick/Substantial effort tier (mirroring the same
  // owner-gating the Add/Edit modals use) — everything else falls back to
  // whatever free-form minutes it was given (Trade subtasks never had an
  // estimate picker to begin with, so st.minutes is just null for them).
  const created = subtasks.map((st,i) => {
    const effortTier = parent.owner==='Josh' ? (st.effortTier||'quick') : undefined;
    return {
      id: uid(), location: parent.location, description: st.text,
      owner: parent.owner, dueDate: st.dueDate || suggested[i], dueType: 'fixed', priority: parent.priority,
      category: parent.category,
      estimatedMinutes: effortTier ? (effortTier==='substantial'?30:10) : (st.minutes || null),
      effortTier,
      status: 'DO', pushCount: 0, deferCount: 0, pushReason: '', createdDate: todayISO(),
      verifier: null, followUpDate: null, startedAt: null, notes: [],
      parentId: parent.id
    };
  });
  state.defs.push(...created);
  parent.status = 'Done';
  parent.notes = parent.notes || [];
  parent.notes.push({ts: new Date().toISOString(), text: `Split into ${created.length} subtask${created.length===1?'':'s'}: ${created.map(c=>c.description).join(', ')}`});
  await sset('defs', state.defs);
  return created;
}
async function dismissSubtaskPrompt(defId){
  const d = state.defs.find(x=>x.id===defId);
  if(!d) return;
  d.subtaskPromptDismissed = true;
  await sset('defs', state.defs);
}

/* ---------- Josh's own forward-looking task schedule (plannedDate) ----------
   A personal commitment - "I'll actually do this Thursday" - separate from
   dueDate/dueOverride (the real deadline). Nothing here is ever set
   automatically; Josh sets/clears it by hand from a deferred item in the
   Suggested Plan, so a real deadline can't drift and a deferred task can't
   quietly get lost. Ids are prefixed d_/c_ so a single string can resolve to
   either a deficiency or a checklist item. */
function resolveScheduleTask(id){
  if(id.startsWith('d_')){
    const d = state.defs.find(x=>x.id===id.slice(2));
    return d ? {kind:'def', ref:d} : null;
  }
  if(id.startsWith('c_')){
    const gi = state.groupInstances.find(x=>x.id===id.slice(2));
    return gi ? {kind:'check', ref:gi} : null;
  }
  return null;
}
async function setPlannedDate(taskId, date){
  const info = resolveScheduleTask(taskId);
  if(!info) return;
  if(date && info.kind==='def') info.ref.deferCount = (info.ref.deferCount||0)+1;
  info.ref.plannedDate = date;
  if(info.kind==='def') await sset('defs', state.defs);
  else await sset('groupInstances', state.groupInstances);
}
async function clearPlannedDate(taskId){
  await setPlannedDate(taskId, null);
}

/* Every open task (deficiency or checklist item) Josh has personally
   scheduled for a future day, grouped for display so the "scheduled out"
   list he's building over time is actually visible somewhere. Today's items
   are excluded since they already show in the main plan above. */
function upcomingPlannedTasks(){
  const today = todayISO();
  const items = [];
  for(const d of state.defs){
    if(d.status==='Done' || !d.plannedDate || d.plannedDate<=today) continue;
    if(!isUnitActiveByLocation(d.location)) continue;
    items.push({id:'d_'+d.id, name:d.description, site:d.location, plannedDate:d.plannedDate});
  }
  for(const u of state.units){
    if(!u.active) continue;
    for(const gi of state.groupInstances.filter(x=>x.unitId===u.id)){
      if(!gi.plannedDate || gi.plannedDate<=today) continue;
      const g = state.checklistGroups.find(x=>x.id===gi.groupId);
      if(!g) continue;
      const {done,total} = groupCompletion(gi, g);
      if(done>=total) continue;
      items.push({id:'c_'+gi.id, name:g.name, site:u.name, plannedDate:gi.plannedDate});
    }
  }
  return items.sort((a,b)=>a.plannedDate.localeCompare(b.plannedDate));
}

/* ---------- manual drag-and-drop order for today's Suggested Plan ----------
   Purely a display-order preference layered on top of buildSuggestedPlan()'s
   own selection/budget logic - it never changes WHICH tasks make today's
   cut, only what order they're shown in. Items not yet touched keep their
   natural computed order and sort after anything Josh has explicitly placed. */
function scheduleItemKey(item){
  return item.type==='def' ? 'd_'+item.ref.id : 'c_'+item.groupInstance.id;
}
function applyManualOrder(items){
  const index = new Map(state.planOrder.map((id,i)=>[id,i]));
  return items.map((item,i)=>({item, i, rank: index.has(scheduleItemKey(item)) ? index.get(scheduleItemKey(item)) : Infinity}))
    .sort((a,b)=> a.rank-b.rank || a.i-b.i)
    .map(x=>x.item);
}
/* Saves the new order and prunes ids that no longer resolve to an open task,
   so this list doesn't grow forever with stale entries from finished work. */
async function savePlanOrder(idsInOrder){
  state.planOrder = idsInOrder.filter(id=>{
    const info = resolveScheduleTask(id);
    return info && !(info.kind==='def' && info.ref.status==='Done');
  });
  await sset('planOrder', state.planOrder);
}

/* ---------- daily safety walkthrough (checklist + per-item photos/notes) ----------
   One record per calendar day, site-wide (not per-unit) - a safety walk
   covers the whole site, not one construction unit. The checklist itself
   (groups/items) is fixed content, not user-editable data, same idea as
   CHECKLIST_GROUPS_SEED for phase checks. Per-item checked state, notes,
   and photos live on the day's walkthrough record, keyed by item id.
   Photos live in Supabase Storage; only the resulting URL is stored here. */
const SAFETY_CHECKLIST_SEED = [
  {id:'job-info', name:'Job Information', items:[
    {id:'medcenter', text:"Post the medical center's number"},
    {id:'toolbox', text:'Keep toolbox talks current'},
    {id:'barricade', text:'Sign/barricade work areas'},
  ]},
  {id:'housekeeping', name:'Housekeeping', items:[
    {id:'trip', text:'Keep work areas clear of trip hazards'},
    {id:'waste', text:'Use waste containers'},
    {id:'walkways', text:'Keep walkways clear'},
    {id:'cords', text:'Keep cords off the floor'},
  ]},
  {id:'fire', name:'Fire Prevention', items:[
    {id:'extinguishers', text:'Keep extinguishers stocked and inspected'},
    {id:'firstaid', text:'Keep first aid kits stocked and inspected'},
    {id:'nosmoking', text:'Enforce no-smoking signage near flammables'},
  ]},
  {id:'tools', name:'Hand, Power & Powder-Actuated Tools', items:[
    {id:'inspecttools', text:'Inspect hand tools'},
    {id:'guards', text:'Keep guards in place'},
    {id:'powdertools', text:'Ensure only authorized operators use powder tools'},
  ]},
  {id:'fallprotection', name:'Fall Protection', items:[
    {id:'railsfalls', text:'Secure rails and cables to prevent falls'},
    {id:'railsobjects', text:'Secure rails and cables to prevent falling objects'},
  ]},
  {id:'ladders', name:'Ladders', items:[
    {id:'ladder36', text:'Ladders must extend 36" above the landing'},
    {id:'laddersecured', text:'Ladders must be secured'},
    {id:'ladderdamaged', text:'Ladders must be pulled if damaged'},
    {id:'ladderopen', text:'Ladders must be fully opened if step-style'},
  ]},
];

function todaySafetyWalkthrough(){
  return state.safetyWalkthroughs.find(w=>w.date===todayISO()) || null;
}
async function ensureTodayWalkthrough(){
  let w = todaySafetyWalkthrough();
  if(!w){
    w = {id:uid(), date:todayISO(), onSiteNotes:'', itemStatus:{}, itemPhotos:{}, itemNotes:{}, createdAt:new Date().toISOString(), updatedAt:new Date().toISOString()};
    state.safetyWalkthroughs.push(w);
    await sset('safetyWalkthroughs', state.safetyWalkthroughs);
  }
  return w;
}
async function saveWalkthroughNotes(walkthroughId, notes){
  const w = state.safetyWalkthroughs.find(x=>x.id===walkthroughId);
  if(!w) return;
  w.onSiteNotes = notes;
  w.updatedAt = new Date().toISOString();
  await sset('safetyWalkthroughs', state.safetyWalkthroughs);
}
async function toggleSafetyItem(walkthroughId, itemId, checked){
  const w = state.safetyWalkthroughs.find(x=>x.id===walkthroughId);
  if(!w) return;
  w.itemStatus[itemId] = checked;
  w.updatedAt = new Date().toISOString();
  await sset('safetyWalkthroughs', state.safetyWalkthroughs);
}
async function saveSafetyItemNote(walkthroughId, itemId, note){
  const w = state.safetyWalkthroughs.find(x=>x.id===walkthroughId);
  if(!w) return;
  w.itemNotes[itemId] = note;
  w.updatedAt = new Date().toISOString();
  await sset('safetyWalkthroughs', state.safetyWalkthroughs);
}
async function addSafetyItemPhoto(walkthroughId, itemId, photoUrl){
  const w = state.safetyWalkthroughs.find(x=>x.id===walkthroughId);
  if(!w) return;
  if(!w.itemPhotos[itemId]) w.itemPhotos[itemId] = [];
  w.itemPhotos[itemId].push({id:uid(), photoUrl, createdAt:new Date().toISOString()});
  w.updatedAt = new Date().toISOString();
  await sset('safetyWalkthroughs', state.safetyWalkthroughs);
}
async function removeSafetyItemPhoto(walkthroughId, itemId, photoId){
  const w = state.safetyWalkthroughs.find(x=>x.id===walkthroughId);
  if(!w) return;
  w.itemPhotos[itemId] = (w.itemPhotos[itemId]||[]).filter(p=>p.id!==photoId);
  w.updatedAt = new Date().toISOString();
  await sset('safetyWalkthroughs', state.safetyWalkthroughs);
}

function makeInstance(unitId, masterId){
  return {id:uid(), unitId, masterId, status:'Open', pushCount:0, pushReason:'', completedDate:null, dueOverride:null, createdDate:todayISO()};
}

/* find best matching schedule finish date for a unit + master check item */
function computeDueDate(unitId, masterItem){
  if(!masterItem.matchPhase) return null;
  const u = state.units.find(x=>x.id===unitId);
  if(!u) return null;
  const matches = state.schedule.filter(s =>
    s.location && s.location.toLowerCase().includes(u.name.toLowerCase()) &&
    s.subject && s.subject.toLowerCase().includes(masterItem.matchPhase.toLowerCase())
  );
  if(matches.length===0) return null;
  // use the earliest finish date among matches
  const finish = matches.map(m=>m.finishDate).sort()[0];
  return addDays(finish, -masterItem.offsetDays);
}

function instanceInfo(inst){
  const m = state.master.find(x=>x.id===inst.masterId);
  const u = state.units.find(x=>x.id===inst.unitId);
  const due = inst.dueOverride || (m ? computeDueDate(inst.unitId, m) : null);
  return {m,u,due};
}

/* Deficiencies are matched to units by name (d.location), not unitId, so a
   missing unit (name typo, or never added) is treated as active — don't
   let a lookup miss silently hide someone's open item. */
function isUnitActiveByLocation(location){
  const u = state.units.find(x=>x.name===location);
  return !u || u.active!==false;
}

async function setUnitActive(unitId, active){
  const u = state.units.find(x=>x.id===unitId);
  if(!u) return;
  u.active = active;
  await sset('units', state.units);
}

function dueStatus(due, status){
  if(status==='Done') return 'done';
  if(!due) return 'open';
  if(due < todayISO()) return 'overdue';
  if(due === todayISO()) return 'today';
  return 'open';
}

/* ---------- fan-out when adding master item ---------- */
async function addMasterItem(item){
  state.master.push(item);
  for(const u of state.units){ if(u.active){ state.instances.push(makeInstance(u.id, item.id)); } }
  await sset('master', state.master);
  await sset('instances', state.instances);
}

async function addUnit(unit){
  state.units.push(unit);
  for(const m of state.master){ state.instances.push(makeInstance(unit.id, m.id)); }
  for(const g of state.checklistGroups){ state.groupInstances.push(makeGroupInstance(unit.id, g.id)); }
  await sset('units', state.units);
  await sset('instances', state.instances);
  await sset('groupInstances', state.groupInstances);
}

