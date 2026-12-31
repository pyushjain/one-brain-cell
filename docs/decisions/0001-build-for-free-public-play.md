# 0001 — Build a free cooperative game for friends and strangers

Accepted in round 1 (Q1, Q4, Q5, Q8).

## Context

The creator wants something fun to play with up to two or three friends and share publicly. Someone arriving alone should be able to meet other players. The project has no commercial goal or spending budget.

## Decision

Design for two to four people sharing a character in a browser. Support groups of friends and strangers. Players must be able to participate without voice chat. The game is free to play and has no monetization plan.

AI handles implementation and verification. The creator makes design decisions and should be able to try the game without editing code. Keep development and operation within a zero budget.

## Consequences

- A private playtest can test the controls. It cannot establish whether strangers can coordinate without speaking.
- A player needs to understand what they control, what the group is attempting and what teammates are doing from the game itself.
- Public play raises questions about empty rooms, disruptive players and hosting capacity. We have yet to choose how to handle these. No service or capacity guarantee has been selected.
