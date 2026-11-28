# Star Child

A live visualiser for storytelling.

A storyteller stands in front of a large screen. Behind them, a soft, translucent figure follows their body, and the sound of their voice grows out of it as light. Whispers draw the figure in and make it more solid. Shouts and screams make it bigger. When the storyteller falls silent, the figure slowly curls back into a small, pulsing seed, and it grows again as the story continues.

Nothing is ever fully solid, and there are no hard edges. The figure is an interpretation of the person, not a picture of them.

## What it does

- **Follows the storyteller:** a shadow-like figure that moves with them, from a webcam outline (live body tracking) or a simulated figure for demos. Kinect support is planned.
- **Listens to the voice:** reads loudness, pitch, brightness, roughness and dynamics to tell a whisper, mumble, normal talk, shout, growl or scream apart. Each one shapes the figure differently.
- **Turns the voice into light:** five voice styles: spectrum bars, wireframe membrane, flowing strands, liquid glass and neon rings. Effects are faint close to the body and strongest at their edges.
- **Breathes with the story:** size and solidity change slowly, like breathing. A loud moment followed by sudden silence is caught as a beat.
- **Rests in silence:** after a pause, the figure shrinks back into an abstract seed form.
- **Sets the scene:** 16:9 layered vector backgrounds (Bristol, London, dusk hills, dawn, storm, night sky, aurora, plain dark stage) that shift with depth as the storyteller moves.
- **Reacts to words (optional):** swearing produces sharp spikes, and some scenes respond to keywords.

## Running it

Requires Python 3 and Chrome or Edge.

1. Double-click `Start Storycraft.cmd` (Windows), or run:
   ```
   python serve.py 8765
   ```
2. Open http://localhost:8765. Browsers only allow microphone and webcam access on `localhost` or `https`, so opening `index.html` directly won't work.
3. Choose **Start with microphone**, or **Watch a demo voice** to see it without a mic.
4. Open settings (**S**) and run **Sound check**: speak at your normal storytelling level for 4 seconds so the visualiser knows your baseline.

## Controls

| Key | Action |
|---|---|
| Mouse | Moves the simulated figure across and into the stage |
| S | Settings |
| D | Live readout of what the visualiser hears |
| N | Add a note to the session log |
| F | Fullscreen |
| H | Hide the info bar |
| 1–8 | Switch background |
| V | Next voice style |

## Settings

Everything can be switched live: background, background mood, voice style, person source (webcam or simulated), how limbs pulse while talking, shadow tone, seed form, the response to a beat after a shout, where swearing spikes come from, silence timings, and word listening.

## Privacy

- Audio and video are processed in the browser on your own computer and are never recorded.
- Webcam body tracking uses Google's MediaPipe, which is downloaded once from the internet and then runs locally.
- **Word listening** uses the browser's built-in speech recognition. In Chrome and Edge this sends audio to the browser maker's cloud service to transcribe. Turn it off in settings if you don't want that.
- `serve.py` writes a session log (readings, events, notes and, if enabled, transcribed speech) to `logs/`. That folder is excluded from Git.

## Project structure

```
index.html, style.css     Page and layout
serve.py                  Local server and session log
js/main.js                Stage, timing and the figure's behaviour
js/voice.js               Microphone analysis and voice-type detection
js/person.js              Simulated figure and body outline
js/webcam.js              Webcam body tracking
js/effects.js             Voice styles, swearing spikes and the silence seed
js/backgrounds.js         Layered vector backgrounds
js/speech.js              Word listening
js/feedback.js            Sends session events to the log
```

## Status

Early prototype. Voice-type thresholds are first estimates and need tuning against real voices.
