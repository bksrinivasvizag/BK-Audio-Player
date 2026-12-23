# BK Audio Player 1.5.23 — bug check and fixes, 23 December 2026

**All 39 items are fixed in the code. Not released yet.**

**How each bug was found**

- **[seen]** — made to happen in a test copy of the app (throwaway settings, silent songs).
- **[script]** — made to happen with a small script against one module.
- **[code]** — followed through the code.
- **[review]** — found by reading the code; not checked a second time.
- **[maybe]** — likely, but depends on timing or on another program.

**How each fix was checked**

- **(app)** — tried in a test copy of the app.
- **(script)** — tried with a small script, outside the app.
- **(read)** — only the code was read.

## Fix first

1. [seen] Queue songs on a drive that is off at start-up were removed for good. → **Fixed (app).** They stay, marked "Not found — is the drive connected?", with their timing, and come back when the drive does.
2. [code] Mac: after the player window was closed, schedules were used up without playing. → **Fixed (read; not tried on a Mac).** The window opens again when a time comes.
3. [seen] "Clear at end" deleted songs waiting for a set time. → **Fixed (app).**
4. [seen] The operator lock could be passed by clicking a "Coming up" row. → **Fixed (app).**
5. [code] "Restart and update" during a recording killed it. → **Fixed (read; no real update tried).** It asks first.
6. [code] Portable version: "Start with Windows" and the right-click menu pointed into a temporary folder. → **Fixed (read; not tried on a portable build).**
7. [script] A NAS or USB song replaced under the same name kept playing the old copy. → **Fixed (script).**
8. [script] Music folder on a network drive: local copies were copied again every minute. → **Fixed (script).**

## Playing and queue

9. [review] Removing a folder row while its songs play left hidden songs. → **Fixed (app).**
10. [review] "Play next" while a folder's songs play: the song never played. → **Fixed (app).** It plays after the folder's songs.
11. [review] A set time during a wait or "stop after each" skipped the next song. → **Fixed (read).**
12. [seen] "Play all" put the library's own entries in the queue. → **Fixed (app).**
13. [review] A set time on the stopped current song was cancelled on restart. → **Fixed (read).**
14. [review] "Add to favourites" saved folders and live channels as entries that cannot play. → **Fixed (app for folders; read for live channels).**
15. [review] Files added while a folder was being scanned stayed missing. → **Fixed (read).**
16. [review] Dropping a song on a "Wait …" strip sent it to the end. → **Fixed (read).**
17. [review] Removing the scheduled song that was playing left the player out of step. → **Fixed (read).**
18. [maybe] Mini player: dragging the position slider could be undone. → **Fixed (read).**

## Scheduler

19. [code] Deleting or turning off a schedule did not cancel a start already waiting. → **Fixed (app for "fade out before"; read for a waiting YouTube live).**
20. [code] One schedule's end time also removed a later schedule queued behind it. → **Fixed (read).**
21. [code] Second sound card: a file that cannot play also skipped the next one. → **Fixed (read).**
22. [review] Second sound card: a follow-on schedule's end time was ignored. → **Fixed (read).**
23. [review] A slow "Add" in the schedule editor could land in another schedule. → **Fixed (read).**
24. [script] "Fade out before" was lost just after midnight. → **Fixed (script).**
25. [script] Measuring a large folder delayed all other folder schedules. → **Fixed (script).**
26. [script] "Skip when every song has played" with "new songs first" replayed songs. → **Fixed (script).**
27. [maybe] A stop time matching a schedule start could leave the schedule stuck. → **Fixed (read).**

## Recorder, backup, update, YouTube, playlists

28. [code] Pressing Record while the input was opening could write every block twice. → **Fixed (read).**
29. [script] Two recordings with the same name shared one markers CSV. → **Fixed (script).**
30. [review] Restoring a backup while an update was waiting could leave the player closed. → **Fixed (read).**
31. [review] A backup deleted the previous good file too early. → **Fixed (script).**
32. [script] Restoring under another Windows user lost the "already played" history. → **Fixed (script).**
33. [review] Turning the NAS option off did not stop a move already running. → **Fixed (script).**
34. [maybe] A very long MP3 conversion could be stopped after 5 minutes. → **Fixed (script).** The limit is now 60 minutes while converting.
35. [maybe] A silence check that was cut off was saved as complete. → **Fixed (script).**
36. [code] Security: a playlist name with line breaks added lines to the `.m3u8` file. → **Fixed (app).**
37. [review] "Add to playlist" damaged a `.m3u` saved in the Windows code page. → **Fixed (app).**
38. [maybe] Portable version: a second start could delete files of the running copy. → **Fixed (read; not tried on a portable build).**
39. [maybe] Quitting could lose the last few seconds of changes. → **Fixed (read).**

## Found while fixing, also fixed

- The mini player grew a little bigger every time it was reopened (app).
- Esc did not close the PIN box (app).
- A schedule on the player's sound card showed a volume that it does not use (read).

## What behaves differently now

- "Clear at end" and "Remove played" keep songs that are not found or still waiting for a set time.
- Once a scheduled time is about to play, single songs cannot be skipped or swapped. Skipping the whole time still works.
- Portable version: tick "Start with Windows" once more. It has no right-click menu entry. A second start leaves a hidden process until the player closes.
- A song replaced on a pendrive or NAS is copied again.
- A recording may get " (2)" if a markers file with that name exists.

## Not changed

- Closing the Recorder while the input is still opening can leave the input open.
- Quitting in the middle of an MP3 conversion can leave a half file.
- Build tools: 12 `npm audit` advisories (1 critical, `cross-spawn`). `npm audit fix` fixes `cross-spawn` and `tar` without breaking changes. It downloads packages, so it was not run.
- Shipped app: 2 moderate (`semver` inside `electron-updater`). Low risk here.
- `build.yml` in the project root is an old copy; GitHub only uses `.github/workflows/build.yml`.

## Not tried at all

macOS, the portable build, a real NAS or pendrive, YouTube downloads, a real update, a second sound card, real recording, the phone remote.
