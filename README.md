# Hollow Purple

A browser-based, anime-inspired augmented reality experiment that brings gesture-controlled energy effects to a live webcam feed. Inspired by the Red, Blue and Hollow Purple abilities in *Jujutsu Kaisen*.

## Features

- Real-time two-hand tracking using MediaPipe Hands.
- Intentional energy summoning through a closed-fist-to-open-palm gesture.
- Four characters with their own moves and domains: Gojo, Naoya, Yuta and the Absolute Solver.
- Synthesised sound effects with no audio files.
- Fingertip tracking and directional projectile release.
- Red and Blue fusion into a larger Hollow Purple orb.
- Animated sprite sheets, dynamic lighting, branching lightning and particle effects.
- Simulated gravitational attraction, shockwaves, debris and environmental damage.
- Minimal, edge-to-edge camera interface.

## Getting started

Requirements: a modern browser (Chrome or Edge recommended), a webcam, internet access for MediaPipe, and a local HTTP server. No backend or npm installation is required.

1. Download or clone this repository.
2. Open the project folder in VS Code.
3. Open `index.html` with the Live Server extension.
4. Allow camera access. If automatic startup fails, click **Start camera**.
5. Optionally press F11 for browser fullscreen.

Alternatively, if Python is installed, run the following from the project root:

```bash
python -m http.server 8000
```

Open `http://localhost:8000` in your browser. Camera access requires localhost or HTTPS.

### On a phone

Phones only allow camera access over HTTPS, so opening your computer's local address (`http://192.168.x.x:8000`) will not work. Host the folder on any static HTTPS host, such as GitHub Pages (**Settings → Pages → Deploy from a branch**), then open that link in Safari or Chrome and allow the camera.

Prop the phone up so both hands are free. Landscape shows more of the camera's width, which leaves more room for fusing Red and Blue. Phones start with MediaPipe's lighter hand model and move up to the accurate one if they are fast enough.

## Gesture controls

Every character uses similar gestures. Switch between them with the button in the bottom left.

| Gesture | Gojo | Naoya | Yuta |
| --- | --- | --- | --- |
| Close fist, then open palm | Red (right), Blue (left) | Film frames that trail your hand | Cursed energy |
| Extend a single finger | Move the orb to its tip | Move the frames to its tip | Draw a katana |
| Quickly flick that finger | Launch it | Freeze part of the scene, then shatter it | Throw a slash |
| Bring both hands' fingertips together | Hollow Purple | 24 frames: flick to freeze the whole screen | Rika and Pure Love: flick to fire the beam |
| Cross index and middle fingers and hold, or press **Domain** | Infinite Void | Time Cell Moon Palace | Authentic Mutual Love |
| Close fist | Dismiss held energy | Dismiss | Dismiss |

**Absolute Solver** (from *Murder Drones*) gives each hand its own job:

| Gesture | Result |
| --- | --- |
| Right hand: close fist, then open palm | Load the Solver. Its symbol follows how you move: TRANSLATE, ROTATE or SCALE |
| Right hand: close fist again | [NULL], a black hole that bends the camera picture |
| Left hand: raise index and middle fingers together | Red and Blue merge into a purple ball |
| Touch the ball to the black hole | ERROR, then Hollow [NULL] |
| Raise one finger and flick it | Throw what you are holding |
| Press **Domain** | Absolute Solver domain |

Shots are 1.5 times larger inside a domain. Sound starts after your first tap or key press, because browsers block it until then.

## Project structure

```text
Hollow-Purple/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── app.js
│   ├── casters.js
│   ├── domain.js
│   ├── solver.js
│   └── sound.js
├── assets/
│   ├── loop.png
│   ├── summoning.png
│   ├── red-shoot.png
│   ├── red-impact.png
│   ├── blue-loop.png
│   ├── blue-summoning.png
│   ├── blue-shoot.png
│   ├── blue-impact.png
│   ├── purple-loop.png
│   ├── purple-summoning.png
│   ├── purple-shoot.png
│   └── purple-impact.png
├── .gitignore
└── README.md
```

## How it works

```mermaid
flowchart TD
    A[Webcam feed] --> B[MediaPipe Hands]
    B --> C[Hand landmarks and gesture recognition]
    C --> D[Energy state and fingertip tracking]
    D --> E[Summoning and fusion]
    D --> F[Projectile motion and impact]
    E --> G[Canvas rendering]
    F --> G
    H[Animated PNG sprite sheets] --> G
    G --> I[Live visual overlay]
```

- **HTML:** Camera, canvas and minimal startup interface.
- **CSS:** Fullscreen layout and mirrored camera presentation.
- **JavaScript:** Gesture recognition, hand assignment, animation, motion simulation and rendering.
- **Assets:** Locally stored energy animation sprite sheets.
- **MediaPipe Hands:** Estimates hand landmarks from webcam frames in the browser.

## Performance and limitations

The project uses bounded particle counts, cached damage textures and a frame-based rendering loop. Optional camera lens distortion is disabled by default to reduce rendering overhead.

Effects are simulated overlays, not real-world physics or 3D wall detection. Forward shooting uses approximate landmark depth; gesture accuracy and performance depend on lighting, camera quality and hardware. The camera feed is processed by the browser application; MediaPipe dependencies are loaded from a CDN.

## Credits

- Hand tracking: [MediaPipe Hands](https://github.com/google-ai-edge/mediapipe).
- Visual assets: AI-generated and adapted for this project.
- Creative inspiration: *Jujutsu Kaisen* by Gege Akutami. This is an unofficial fan-inspired project and is not affiliated with the rights holders.

No project license has been specified. Review the applicable asset and dependency terms before redistribution or commercial use.
