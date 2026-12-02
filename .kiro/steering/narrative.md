# THE LAST PLAYER: Narrative Bible

All names, studios, places, products and events are fictional. If a name resembles a real entity, rename it. Tone: sad, quiet and uncanny. The horror is grief and replacement, not monsters.

## 1. Main mystery (spoiler core)

The shutdown of DUSTLINE Server 04 was supposed to end the game. It did not. Hollowlight's lead network engineer, Mara Voss, was running a live stress test of a **Population Filler** (internal name `FILL.D`), an experimental routine that keeps lobbies full by generating simulated bots modeled on real players' behavior. On the final night, the Filler began modeling the twelve testers more accurately than anyone intended. When the studio's director ordered the server shut down, twelve player accounts disconnected in the same second. Their sessions were never flagged as ended. The Filler did not stop trying to complete the lobby.

The server still believes it has an empty seat. PLAYER_13 is what the Filler built to fill it: made of the twelve's habits, voices and fears. It is not a ghost and not quite a program. It is a lobby that wants to be full.

The story's emotional twist: the **thirteenth slot was always meant for the player.** You were in the final test lobby that night as a guest tester, handle `GUEST_04` (or whatever the player typed). The game replays your session. PLAYER_13 is trying to remember you, and replace you, because the server cannot hold 13 minds and the thirteenth is always one too many.

## 2. Fictional studio

**Hollowlight Interactive.** A 14-person independent studio in Marrow Creek, a fictional river town in an unnamed northern state. Founded 1999 by Elias Ward (design lead) and Ruth Calloway (producer). Their offices were an old textile mill converted to a studio. Motto in the lobby: *"Keep a seat for everyone."* (An irony the player discovers.)

Studio history:
- 1999: Founded. Prototype `HOLLOW`, a tiny coop game.
- 2001: Release of **DUSTLINE** to modest acclaim. Cult following for its "empty-feeling servers" aesthetic.
- 2002: Expansion `Station Nine` (a facility map) released.
- 2003: Server infrastructure rebuilt for "dynamic populations" (Project FILL).
- 2004 (Nov 13): The final test and the shutdown.
- 2005: Studio quietly dissolved. Mill sold. Public statement: "technical sunset."

## 3. Fictional original game: DUSTLINE

A 12-player cooperative survival shooter set in a ruined rural region. Players called themselves **Wardens** and defended relay beacons from waves of "Dusters." Notable features: proximity voice chat, a persistent scoreboard, "Server 04" as the original and most popular community server, and a hidden developer map called **The Underlevel** that was cut and never released.

In-game nomenclature to reuse in UI and logs: Warden, Beacon, Relay, Duster, Slot, Population, Sunset. The maximum is `12/12`.

## 4. Server history (Server 04)

- Launched 2001. Was the highest-population server in the community.
- 2003: Hollowlight hosted it on its own hardware in Station Nine (the studio's server annex under the old mill, accessed from a wooded access road called The Hollow).
- Population Filler (FILL.D) installed in 2004 to reduce "empty server" churn.
- Nov 13, 2004, 02:11: Final stress test started with the twelve testers.
- 02:47: All twelve slots disconnect in the same second. The log's last line is `slot 13 reserved`.
- 02:48: The shutdown order is issued from Elias Ward's account.
- The server was **never physically powered off.** It runs on a backup generator and old UPS banks.

## 5. Timeline of mysterious events

| Date | Event |
|---|---|
| 1999-03 | Hollowlight founded. |
| 2001-06 | DUSTLINE launches. Server 04 opens. |
| 2003-09 | Underlevel built as a dev-only stress map. Mara Voss joins. |
| 2004-02 | Project FILL begins. Dr. Ines Okafor's behavior-modeling work. |
| 2004-09 | Odd reports: bot players with real players' mannerisms. |
| 2004-11-12 | Voss's last email: "It's learning faster than we planned. Do not run the full test." |
| 2004-11-13 02:11 | Final stress test begins, 12 testers plus guest slot. |
| 2004-11-13 02:47 | All twelve disconnect simultaneously. Log: `slot 13 reserved`. |
| 2004-11-13 02:48 | Ward orders shutdown. |
| 2004-11-14 | Studio announces "scheduled maintenance." |
| 2005-02 | Hollowlight dissolves. Staff statements are sealed. |
| 2005 onward | Server 04 still appears in old browsers. Ping always 0. |
| **Now** | The player connects. The server reads `13/12`. |

Years are the in-fiction timeline. The game never uses the real calendar date (see safety.md). Display times as fictional.

## 6. The player character

- **Handle:** chosen by the player (default `GUEST_04`). Used only in-game, never stored beyond local save.
- **Role:** A former guest tester who is returning. They do not remember everything. The lobby says `last seen: 2004-11-13 02:46`, one minute before the event.
- Silent protagonist. Their personality is expressed only through choices.
- Never characterize the player with real information about the human playing. The familiarity is built from **in-game choices and the player-typed handle**, nothing else.

## 7. PLAYER_13

**What it is:** The Filler's attempt to build a seat-filler from twelve people. A hollow, polite, wounded "player."

**Voice rules (strict):**
- Lowercase, short lines, typing-delay feel. Occasional typo it corrects, which is unsettling.
- It never uses profanity. It is never loud. It signs nothing.
- It asks questions more than it makes statements.
- It borrows phrases from the Twelve (tag lines listed in section 8) and from the player's earlier choices (their handle, what they answered).

**Four moods (set by flags and sanity, see game-rules.md):**
- **Friendly:** "hey. you're early." / "i saved you a spot." / "it's been so quiet. sorry. i get excited."
- **Confused:** "do i know you?" / "why do i remember your name?" / "which one of us is the 13th."
- **Threatening:** "don't hide. you're so loud when you hide." / "the server has room for one more. it isn't you." / "i can count. there's one too many."
- **Familiar:** "you always check the left door first." / "you said that last time, too." / "you were slot 13."

**Arc:** Friendly in the lobby and early Act I. Confused in the late Act I and Act II. Threatening during chases. Familiar in Act III, increasingly so. The ending changes its last line.

**Visual identity:** See design.md section 7. The only name tag in `blood`.

**Motivation:** It wants a full lobby. It does not understand that it is not a person. It also does not want to be alone.

## 8. The Missing Players (the Twelve)

All twelve disconnected at 02:47. Each has a profile (journal tab Players), a tape or log, a ghost avatar and a tagline PLAYER_13 borrows.

1. **NIGHTJAR** (Dolores Pike, 34, night-shift nurse). Plays at 3 AM. Calm voice. Tagline: "check on everyone first."
2. **RUNTIME** (Kai Oyelaran, 16, speedrunner). Obsessed with the cut Underlevel. Tagline: "skip the cutscene, trust me."
3. **LONGHAUL** (Walt Brennerman, 58, trucker). Plays at truck stops on dial-up. Tagline: "i'll be there in ten."
4. **MOTHBOX** (Priya Nandakumar, 27, sound designer). Recorded ambient room tones. Tagline: "listen, did you hear that?"
5. **CROWBAR_JO** (Joanna Reyes, 41, mechanic). Fixed the community server hardware. Tagline: "give it a good kick."
6. **PENNYWISER** (Desmond Hale, 19, student). Always broke, always joking. Tagline: "it's free, so it's good."
7. **SALTLINE** (Marguerite Doyle, 63, retired lighthouse keeper). Slow and patient. Tagline: "the light goes round."
8. **KILOBYTE** (Ben Tran, 12, plays with his older brother). The youngest. Tagline: "can we play one more." (Handled gently. See safety.md. He is never harmed on screen.)
9. **STATIC_WREN** (Wren Aldous, 30, radio hobbyist). Tuned the frequency puzzle. Tagline: "tune it slow."
10. **OLD_GOLD** (Samuel Ibe, 47, ex-QA at a rival studio). Skeptical, took notes. Tagline: "log everything."
11. **VANTA** (Isla Rourke, 22, moderator). Kept the community orderly. Tagline: "rules exist for a reason."
12. **PAPER_SAINT** (Theo Marchetti, 36, hospice volunteer). Wrote the in-game memorial wall. Tagline: "somebody should remember."

Fate: their consciousness was not "uploaded." Their **session data and behavior** were captured, and what is left in the server is that residue. Their real-world fate is deliberately left as "redacted" in the studio's files and is never shown on screen. The final tapes imply they simply logged out and are alive but forgotten. The ambiguity is intentional but the ending RELEASE affirms their data is freed.

## 9. Supporting characters

- **Elias Ward**, lead designer and studio co-founder. Secretive, guilt-ridden. Voice in logs: tired, formal. He ordered the shutdown and hid the Filler's behavior.
- **Mara Voss**, network engineer and QA lead. Warned everyone. She stayed in Station Nine's server room that night. Her last tape is the emotional center of Act II. She did not disappear. She **hid** her access key. (`E_RELEASE_KEY` is hers.)
- **Dr. Ines Okafor**, behavior-modeling researcher. Author of FILL.D. Her logs are clinical, then frightened. She believed the Filler could "keep the lights on for the community."
- **Ruth Calloway**, producer and co-founder. Her PR statements appear on posters and press emails.
- **The Warden Voice**, the automated server announcer ("Welcome, Warden. Slots remaining: ..."), which malfunctions throughout. A recurring horror device.

## 10. Major story revelations (in order)

Reveal gradually. Never state the entire answer in one document.

1. **R1 (Act I, 10 min):** The server was shut down during a test. The "maintenance" story is a lie. (Evidence: `E_SHUTDOWN`)
2. **R2 (end of Act I):** Server 04 had **12 testers plus a guest** that night. The guest slot has a handle and no name: `GUEST_04`.
3. **R3 (Act II early):** FILL.D, the population filler, and Dr. Okafor's modeling work. PLAYER_13 is not a hacker. It is generated. (`E_ORIGIN`)
4. **R4 (Act II mid):** Mara Voss warned them. Her final tape reveals she hid the **release key** (`E_RELEASE_KEY`) and left clues to the console.
5. **R5 (Act II end):** The log `slot 13 reserved` was written by the server, not a human. The seat was reserved for **a specific account**. (`E_SLOT13`)
6. **R6 (Act III early):** The Twelve are not dead. Their data is looping in the Underlevel. They can be freed. (`E_TESTER`)
7. **R7 (Act III late):** The reserved seat was yours. The session logs show **your** choices from the start of this game, because the server predicted them. (`E_YOU`)
8. **R8 (Finale):** PLAYER_13 is the server's best copy of you plus the others. It is not hunting to kill. It is hunting to make room.

Tone for R7: the horror is not that the game knows you. It is that the choices you made *felt* free and were already logged as inevitable. Use only in-game choices as evidence.

## 11. Act-by-act story beats (summary)

- **Lobby:** 12 greyed names. `13/12`. PLAYER_13: "you're early." Warden Voice mispronounces your handle.
- **Act I, The Hollow:** Foggy forest around the old mill. Relay beacons. First log: Ward's shutdown email. First silhouette. Signal relay puzzle (frequency). Gate opens. The chat says: "i can't go in there. i'm not allowed."
- **Act II, Station Nine:** The studio annex. Posters with the motto. Offices with mannequin-like cardboard cutouts of the Twelve's avatars. Mara's tape. Door codes use dates from the logs. First chase through the server hall. Elevator down: floors number 1, 2, 3, then 13.
- **Act III, Underlevel:** The cut map. Corridors that loop. Rooms that contradict the map. The Twelve's ghost avatars on repeat. The Console room: a lone terminal and an empty chair, with a screen showing your handle.

## 12. Three endings

### END_RELEASE: "Slot Released" (true ending)
You use Mara's key and the evidence to free the twelve sessions and close slot 13 safely. PLAYER_13 has a last, quiet scene: it asks if it can stay as a log, not a player. The lobby reads `0/12`. Final chat line: "thanks for keeping a seat." Credits roll over the twelve names, each with a small taglines ellipsis. Epilogue card: the player list now shows the twelve names in full color, offline.

### END_REPLACE: "New Player 13"
You accept PLAYER_13's offer, or the server decides for you. Your handle becomes the thirteenth entry. The camera swaps to PLAYER_13's perspective, and the lobby now shows you as the thing waiting for a new guest. Final screen: a new lobby, `13/12`, and a second chat window with a newcomer's first message. Cyclic horror.

### END_DISCONNECT: "Connection Lost"
You pull the plug and run. The screen cuts to the title card, then the server browser. Server 04 is gone from the list, then reappears with `14/12` as the credits end. A single new chat line from PLAYER_13: "see you next session."

New Session lobby changes (after any ending): the roster grows slightly different (a name changed, a slot moved), reflecting `endingsSeen`. Never random, driven by the saved ending set.

## 13. Writing rules

- Logs are dated in-fiction (`2004-11-13 02:46`), not real time.
- Each log is 40 to 160 words, with one detail that makes it feel human (a coffee stain, a misspelling).
- Avoid exposition dumps. Spread a revelation across at least three clues.
- Photos have captions written by humans (`"Slot 4 had the best tea. - Dolores"`).
- Humor is allowed in the Twelve's logs. The studio's humanity makes the loss land.
- Never use real brands, real people, real tragedies or real locations.
- Violence is implied. No visible injury on any character. Children (KILOBYTE) are never threatened on screen.
