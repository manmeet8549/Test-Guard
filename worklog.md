---
Task ID: 1
Agent: Main
Task: Fix "Maximum update depth exceeded" error in StudentTestPage + Add teacher monitoring page access

Work Log:
- Investigated the "Maximum update depth exceeded" error in StudentTestPage.tsx at ScrollArea (line 779)
- Found root cause: Timer used `setTimeRemaining((prev) => prev - 1)` but `setTimeRemaining` is a Zustand action `(time: number) => void`, not a React state setter. Passing a function set `timeRemaining` to a function object, causing cascading re-renders through ScrollArea's ResizeObserver
- Fixed timer to use `useAppStore.getState().timeRemaining` for reading current value and `setTimeRemaining(current - 1)` for writing
- Added `submittedRef` to guard all effects (timer, fullscreen, tab detection) from running after submission
- Added timer cleanup at the start of `handleSubmitTest` to prevent post-submit re-renders
- Added "Live Monitor" nav item to teacher sidebar
- Added green "Monitor" button next to active tests in the dashboard table
- Added "Monitor Live" option in the test dropdown menu for active tests

Stage Summary:
- Fixed maximum update depth error by fixing timer pattern and adding submission guards
- Teacher dashboard now has prominent "Monitor" button for active tests
- Sidebar now includes "Live Monitor" navigation item
- All changes pass lint with 0 errors
---
Task ID: 2
Agent: Main
Task: Fix live monitoring to show real student camera/screen feeds (not static placeholders)

Work Log:
- Investigated why teacher monitoring page always showed static mock data placeholders
- Found ROOT CAUSE: Server emitted `student-list` as `{ students: [...] }` wrapper but client expected flat `StudentStatus[]` array. This made `studentStatuses.length` always `undefined` (not > 0), so `hasRealData` was always false
- Found server emitted `student-joined` as `{ student: { id, name } }` but client expected full `StudentStatus` object
- Found `ConnectedStudent` on server lacked `status` field that client's `StudentStatus` type requires
- Fixed server: Changed all `student-list` emissions to send flat array of StudentStatus objects
- Fixed server: Changed `student-joined` emission to send full StudentStatus (not wrapped)
- Fixed server: Added `status: "online"` field to ConnectedStudent, and `timeRemaining` field
- Fixed server: Added `toStudentStatus()` helper to properly convert ConnectedStudent to StudentStatus format
- Fixed server: Auto-flag students when violations >= 3
- Fixed Zustand store: Added `addOrUpdateStudentStatus()` action that adds if not found, updates if exists
- Fixed Zustand store: Updated `updateStudentStatus()` to add new student with defaults if not found
- Fixed LiveMonitoringPage: Changed `hasRealData` to use `isConnected` flag instead of checking `studentStatuses.length > 0`
- Fixed LiveMonitoringPage: Updated `student-joined` handler to use `addOrUpdateStudentStatus`
- Fixed StudentTestPage: Fixed auto-submit bug where `submittedRef.current` was set BEFORE calling `handleSubmitTest`, causing immediate return

Stage Summary:
- Socket protocol mismatch fixed - server and client now use consistent data format
- When teacher is connected to socket, real student data is used (no more mock data)
- When not connected, "Demo Mode" is clearly shown with mock data
- Auto-submit timer bug fixed - test now properly auto-submits when time reaches 0
- 0 lint errors, 7 warnings (all unused eslint-disable directives)
---
Task ID: 3
Agent: Main
Task: Fix black camera footage and teacher panel flickering

Work Log:
- Analyzed video recording uploaded by user to identify visual issues
- Identified ROOT CAUSE of black camera: Two `<video>` elements shared the same `ref={videoRef}` in StudentTestPage.tsx. When `setCameraActive(true)` triggered re-render, the PiP video element stole the ref from the hidden capture video. The `srcObject` was already set on the old ref target, so the PiP video showed black and frame capture also failed.
- Fixed black camera by: (1) Adding separate `pipVideoRef` for the PiP display video, (2) Setting `srcObject` on both the hidden capture video and the PiP video, (3) Using setTimeout to set PiP srcObject after React renders the element, (4) Making hidden videos use position:absolute with 0 dimensions instead of className="hidden"
- Identified ROOT CAUSE of teacher panel flickering: `layout` prop on `motion.div` elements in both student list and video grid caused layout animations on every state update (camera frames update every 500ms). Combined with `AnimatePresence mode="popLayout"` which is specifically designed for layout animations, this caused constant flickering/jumping.
- Fixed flickering by: (1) Removing `layout` prop from all `motion.div` elements in student list and video grid, (2) Removing `transition-all duration-300` from video grid cards, (3) Changing `AnimatePresence mode="popLayout"` to just `AnimatePresence`

Stage Summary:
- Camera footage now shows live video instead of black screen (separate refs for capture vs display)
- Teacher panel no longer flickers when receiving camera/screen frames (removed layout animations)
- 0 lint errors, 7 warnings (all pre-existing unused eslint-disable directives)
