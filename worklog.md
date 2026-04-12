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
