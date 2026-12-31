# 0003 — Prototype a complete Monday

Provisional choices made when the creator asked the team to start building. These are playtest decisions and can change.

## Scope

Use a fixed day with six scenes. Silence an alarm, make breakfast, survive a job interview, eat lunch, exercise and get back into bed. Each has a 60–90 second limit and a short transition. Finishing early advances immediately. A bad interview can cost the job and still lead to lunch.

## Play and technology

Use private room links and codes, public quick play on the same server, preset chat, and solo practice. Start playing solo as soon as possible. With two players, one controls both arms and the other controls the head and legs. With three players, split the arms. With four, split all four roles.

Use Three.js for rendering, with an animated jointed character and simplified movement and grip physics. Keep the simulation shared between local practice and the Node.js room server. The server owns room state and actions. WebSocket clients interpolate updates and move their cameras independently. Everything can be tested locally without a hosting account.

## Open playtest questions

- Does the head player have enough to do in the bedroom and gym?
- Can two strangers figure out a handoff without voice?
- When does a fall make the group laugh and when does it just slow them down?
- Should a repeat playthrough vary the tasks, the order, or the consequences?
