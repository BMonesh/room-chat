# AI-assisted development

## Workflow

ChatGPT assisted with planning, prompt drafting, and code review. Codex implemented the requested changes and ran the verification commands and browser checks. The developer directed the milestones, reviewed the reported results, and manually committed the changes.

## Development reflection

**Confirmed application defect.** During final regression, a controlled server broadcast a message, withheld its acknowledgement, and dropped the sender's connection. The recipient received one copy. The original frontend reconnected without warning the sender that delivery was uncertain. The fix records the pending operation type. If the connection drops while a send is awaiting acknowledgement, the client shows the uncertainty warning and keeps it visible through reconnect. Repeating the scenario confirmed the warning and one copy at the recipient.

**Dependency and environment issues.** An early npm audit flagged a transitive `ws` dependency. A targeted override selected a patched version, and both audits reported zero vulnerabilities during final regression. A later in-place client install hit a Windows file lock while a development server was running. Verification used a fresh lockfile install in an isolated copy. Temporary verification processes were stopped. Filesystem cleanup for that external copy was blocked by the execution environment.

**Race conditions considered.** The frontend was designed to guard late acknowledgements and handle messages that arrive immediately after a room switch. Controlled browser checks exercised stale callbacks, membership timeouts, and immediate post-switch delivery.

**Scope and follow-up.** RoomChat is a single-server demo with in-memory rooms and best-effort delivery. The permanent suite tests the backend protocol. Browser verification used Chromium and temporary diagnostics. Automating the browser disconnect scenario and testing additional browser engines, high-latency networks, and sustained load would improve confidence beyond the demo.

## Original milestone prompts

These are the nine prompts submitted to Codex in the implementation chat. The first three are copied from chat history and the remaining six from the pasted prompt files. The blocks preserve the submitted wording and literal Markdown escapes. Line endings are normalized for this repository.

<details>
<summary>1. Initial architecture planning</summary>

~~~~text
\# Project Context\
\
I am building a small real-time multiplayer chat application as part of a software engineering interview assignment.\
\
The company explicitly encourages AI-assisted development. They prioritize a working application, understanding of the code, engineering decisions, and incremental Git history over polished UI or complex architecture.\
\
\## Original Assignment\
\
Build a real-time chat app with rooms. People join a room by name, and messages go out live to everyone in that room. If you get time: message timestamps and a bit of styling.\
\
The application should run in a browser and should be achievable within approximately two hours.\
\
\## Preferred Technology Stack\
\
\- Frontend: React with Vite and JavaScript\
\- Backend: Node.js with Express\
\- Real-time communication: Socket.IO\
\- Styling: Plain CSS\
\- Version control: Git\
\
\## Functional Requirements\
\
\- Users can enter a display name.\
\- Users can join a room by entering its name.\
\- Users can send and receive messages in real time.\
\- Messages must only be delivered to users in the corresponding room.\
\- Users can leave or switch rooms.\
\- Messages should include sender names and timestamps.\
\- Provide basic input validation and connection status.\
\- Keep the interface simple and functional.\
\
\## Constraints\
\
\- No database or persistent message storage.\
\- No authentication or authorization system.\
\- No external services.\
\- No unnecessary dependencies.\
\- No complex state management libraries.\
\- No premature optimization or overengineering.\
\- Keep the code beginner-friendly, readable and easy to explain during a technical interview.\
\
\## Development Workflow\
\
We will implement this project incrementally through separate milestones.\
\
For every future implementation task:\
\
\- Only implement the explicitly requested milestone.\
\- Do not implement future milestones without approval.\
\- Explain important technical decisions and assumptions.\
\- Report files created or modified.\
\- Report commands executed and their actual results.\
\- Explain known limitations and potential bugs.\
\- Provide manual verification steps.\
\- Suggest an appropriate Git commit message.\
\- Do not automatically commit or push changes.\
\- Do not hide errors, invent test results or fabricate development history.\
\
\## Current Task: Planning Only\
\
Inspect the current workspace without modifying any files.\
\
Provide a concise technical implementation plan covering:\
\
1\. Proposed application architecture.\
2\. Recommended folder structure.\
3\. Required dependencies and their purpose.\
4\. Socket.IO event names and payload structures.\
5\. How room membership will be managed on the server.\
6\. How messages will be isolated between rooms.\
7\. How room switching and disconnections will be handled.\
8\. How React socket listeners will be registered and cleaned up.\
9\. Incremental implementation milestones.\
10\. Testing strategy and important edge cases.\
11\. Technical trade-offs and known limitations.\
\
Keep the plan appropriate for a two-hour interview assignment.\
\
Do not write implementation code, create files, install dependencies or make Git commits yet.\
\
Wait for my approval before proceeding with implementation.
~~~~

</details>

<details>
<summary>2. Project scaffolding</summary>

~~~~text
The proposed architecture and implementation plan are approved.\
\
We will proceed incrementally with smaller implementation milestones and manual Git commits after each verified milestone.\
\
\## Additional architecture decisions\
\
Retain the previously proposed architecture, with the following additions for future milestones:\
\
\- Use port 3000 as the default backend port and 5173 as the frontend development port.\
\- Prefix application-specific Socket.IO rooms with \`chat:\` internally to avoid collisions with Socket.IO's internal rooms.\
\- Use acknowledgement timeouts for client requests.\
\- Prevent sending messages while disconnected or during room membership changes.\
\- Keep the latest confirmed room accessible to socket listeners without repeatedly registering them.\
\- Keep the implementation simple and avoid introducing unnecessary abstractions.\
\
\## Current milestone: Project Scaffolding\
\
Implement only the initial project structure and basic server startup.\
\
\### Backend\
\
\- Create a \`server/\` directory.\
\- Initialize a Node.js project using npm.\
\- Install Express and Socket.IO.\
\- Use JavaScript with ES modules.\
\- Create a minimal Express application in \`server/index.js\`.\
\- Create a Node HTTP server using the Express application so that Socket.IO can be attached in the next milestone.\
\- Listen on \`process.env.PORT\` or port 3000 by default.\
\- Implement a \`GET /health\` endpoint returning \`{ "status": "ok" }\`.\
\- Add \`npm start\` and \`npm run dev\` scripts. Prefer Node's built-in watch mode if supported by the installed Node version.\
\
\### Frontend\
\
\- Create a \`client/\` directory using Vite with the React JavaScript template.\
\- Install the required dependencies, including \`socket.io-client\`.\
\- Remove unnecessary Vite starter assets, demo components, logos and default styling.\
\- Retain a minimal React application displaying the project name "RoomChat" and a short placeholder description.\
\- Configure Vite to use port 5173 and proxy \`/socket.io\` requests to the backend at \`http\://localhost:3000\`, with WebSocket proxy support enabled.\
\- Retain React Strict Mode.\
\
\### Repository\
\
\- Create an appropriate root \`.gitignore\` that excludes node_modules, build output, environment files, logs and unnecessary OS/editor-generated files.\
\- Retain both npm package-lock.json files.\
\- Do not introduce a monorepo tool, Docker, database, authentication, Tailwind or additional dependencies.\
\- Do not create the final README or development documentation yet.\
\
\### Verification\
\
\- Inspect the installed Node.js and npm versions before choosing tooling.\
\- Verify that dependency installation succeeds.\
\- Verify that the backend starts and the health endpoint returns the expected response.\
\- Verify that the frontend builds successfully.\
\- Verify frontend startup if the execution environment permits it.\
\- Stop any temporary processes started for verification.\
\- Report any verification steps that could not be performed.\
\
\### Scope restrictions\
\
Do not implement Socket.IO connection handlers, room management, messaging, chat forms, or other future milestones yet.\
\
Do not automatically commit or push changes.\
\
\### Expected response\
\
After completing this milestone, provide:\
\
1\. Summary of changes.\
2\. Resulting project directory structure, excluding generated dependency directories.\
3\. Files created or modified.\
4\. Dependencies installed and their purpose.\
5\. Important implementation decisions.\
6\. Commands executed and actual verification results.\
7\. Known issues, assumptions or limitations.\
8\. Manual instructions for me to run and verify the application.\
9\. Output of \`git status --short\`.\
10\. Suggested Git commit message.\
\
Wait for my approval before proceeding to the next milestone.
~~~~

</details>

<details>
<summary>3. Socket.IO connection management</summary>

~~~~text
The project scaffolding milestone is approved. I will manually commit the verified scaffolding before proceeding.

## Current milestone: Socket.IO Connection and Connection Status

Implement only the real-time connection between the React frontend and the Node.js backend.



Do not implement room management or messaging yet.

### Before implementation

- Inspect the existing source files and package manifests.
- Check `git status --short` and `git log --oneline -3`.
- Confirm that the scaffolding milestone has been committed and the working tree is clean.
- If the initial commit is missing or unexpected changes exist, stop and report them before modifying files.

### Backend requirements

- Attach a Socket.IO Server instance to the existing Node HTTP server in `server/index.js`.
- Register a connection handler.
- Log when a client connects, including its socket ID.
- Register a disconnect handler and log the socket ID and disconnect reason.
- Preserve the existing Express health endpoint and configurable backend port.
- Use the existing Vite proxy architecture. Do not introduce unnecessary CORS configuration.
- Do not add room or messaging event handlers yet.

### Frontend requirements

- Create `client/src/socket.js`.
- Initialize one shared Socket.IO client instance using the same-origin connection.
- Disable automatic connection using `autoConnect: false`.
- Update `App.jsx` to display the current connection status.
- Support connecting, connected, disconnected, and connection error states.
- Register named handlers for `connect`, `disconnect`, and `connect_error` inside a React `useEffect`.
- Register listeners before initiating the connection.
- Remove the exact registered handlers during effect cleanup and disconnect the socket.
- Preserve React Strict Mode.
- Allow Socket.IO's built-in reconnection mechanism to operate normally.
- Keep the interface minimal. A simple connection status label is sufficient.

### Verification requirements

Perform the following checks wherever the execution environment permits:

1. Confirm that the existing `/health` endpoint still works.
2. Confirm that the frontend builds successfully.
3. Start the backend and frontend and verify a successful Socket.IO connection through the Vite proxy.
4. Verify whether the connection successfully upgrades to WebSocket transport. Report the actual observed transport.
5. Open two browser tabs and verify that they establish independent socket connections.
6. Stop the backend and verify that the frontend reflects the disconnection.
7. Restart the backend and verify automatic reconnection.
8. Check that React Strict Mode does not leave duplicate active connections or duplicate listeners after initialization.
9. Verify that the existing `ws` dependency override does not cause observable connection problems.
10. Stop all temporary verification processes.

Distinguish actual browser verification from programmatic or HTTP-only checks. If browser-based checks cannot be performed, report them as pending manual verification rather than claiming they passed.

### Scope restrictions

- No room joining or leaving.
- No message sending or receiving.
- No chat forms.
- No authentication, database, or additional dependencies unless strictly necessary.
- No unnecessary refactoring.
- Do not commit or push changes automatically.

### Expected response

After implementation, provide:

1. Summary of changes.
2. Files created or modified.
3. Important technical decisions and their reasoning.
4. Complete contents of `server/index.js`, `client/src/socket.js`, and `client/src/App.jsx` for external code review.
5. Commands executed and actual verification results.
6. Any errors encountered and how they were resolved.
7. Known limitations or uncertainties.
8. Manual verification steps.
9. Git diff summary and `git status --short` output.
10. Suggested Git commit message.

Wait for my approval before proceeding to the next milestone.
~~~~

</details>

<details>
<summary>4. Room management and validation</summary>

~~~~text
The Socket.IO connection milestone has been reviewed and approved. I will manually commit the verified changes before proceeding.

## Current milestone: Server-side Room Management and Input Validation

Implement room joining, leaving, switching, and server-side membership management.

Do not implement messaging or the frontend chat interface yet.

## Before implementation

- Inspect the existing source code.
- Run `git status --short` and `git log --oneline -3`.
- Confirm that the previous Socket.IO connection milestone has been committed and the working tree is clean.
- If the expected commit is missing or unexpected changes exist, stop and report them.

## Backend requirements

Implement the following Socket.IO events inside the existing connection handler.

### Event: room:join

Client payload:

```javascript
{
  displayName: "Monesh",
  roomName: "gaming"
}
```

Successful acknowledgement:

```javascript
{
  ok: true,
  roomName: "gaming"
}
```

Failed acknowledgement:

```javascript
{
  ok: false,
  error: "Human-readable validation error"
}
```

Requirements:

- Validate the payload before destructuring or accessing its properties.
- Safely handle null, undefined, arrays, primitives, malformed objects, and missing fields.
- Require displayName and roomName to be strings.
- Trim both inputs.
- Display names must contain between 1 and 32 characters after trimming.
- Room names must contain between 1 and 40 characters after trimming.
- Room names may contain only ASCII letters, digits, hyphens, and underscores.
- Normalize room names to lowercase.
- Prefix internal Socket.IO room names with `chat:`. For example, `gaming` becomes `chat:gaming`.
- Keep the normalized, unprefixed room name and validated display name in `socket.data`.
- Each socket may belong to at most one application-specific chat room.
- Validate the destination before leaving the current room.
- Invalid room join requests must not modify existing valid membership or display name.
- When switching rooms, leave the previous application room before joining the new room.
- Repeated joins to the same normalized room must be idempotent with respect to membership.
- A valid repeated join may update the display name.
- Send the success acknowledgement only after membership and socket.data have been updated.
- Handle missing or invalid acknowledgement callbacks safely without crashing the server.

### Event: room:leave

The event has no payload and accepts an acknowledgement callback.

Successful acknowledgement:

```javascript
{
  ok: true
}
```

Requirements:

- Leave the current application room if one exists.
- Clear the corresponding room and display name from socket.data.
- Treat leaving without an active room as a successful no-op.
- Handle missing or invalid acknowledgement callbacks safely.
- Do not interfere with Socket.IO's internal socket ID room.

### Disconnection

- Rely on Socket.IO's built-in automatic room membership cleanup.
- Preserve the existing connection and disconnection logging.
- Do not introduce a separate global user map or room map.

## Implementation constraints

- Keep the implementation simple and easy to explain.
- Use small validation helper functions where they improve readability.
- Keep the implementation in `server/index.js` unless there is a compelling reason to separate it.
- Preserve the existing health endpoint and Socket.IO connection functionality.
- Do not add dependencies.
- Do not implement authentication, persistent rooms, room passwords, user presence, or messaging.
- Do not modify the React frontend for this milestone.

## Verification

Use programmatic Socket.IO clients with the already installed socket.io-client dependency wherever possible.

Verify the following:

1. A valid user can join a room.
2. Two different clients can join the same room.
3. Room names are trimmed and normalized to lowercase.
4. Repeated joins do not create duplicate membership.
5. A client can switch from one room to another.
6. A client can leave its current room.
7. Leaving without an active room is a successful no-op.
8. Empty, whitespace-only, oversized, and invalid room names are rejected.
9. Invalid display names are rejected.
10. Null, undefined, primitive, array, and malformed payloads do not crash the server.
11. A failed room switch preserves the previous valid membership and display name.
12. Missing acknowledgement callbacks do not crash the server.
13. Disconnecting removes the socket from its application room.
14. Internal application room names are prefixed with `chat:`.
15. The health endpoint and existing frontend build continue to work.

Where membership cannot be verified directly from a client acknowledgement, use temporary server-side diagnostics or another appropriate testing method. Do not claim that an acknowledgement alone proves actual room membership.

Do not expose debug endpoints or internal membership information in the final application solely for testing.

Stop all temporary processes after verification.

## Expected response

Provide:

1. Summary of changes.
2. Complete contents of the updated `server/index.js`.
3. Any additional files created or modified.
4. Explanation of room membership and validation logic.
5. Actual test results for each verification requirement.
6. Errors encountered and how they were resolved.
7. Known limitations and uncertainties.
8. Git diff summary and `git status --short`.
9. Suggested Git commit message.

Do not automatically commit or push changes.

Wait for my approval before proceeding to messaging.
~~~~

</details>

<details>
<summary>5. Real-time messaging</summary>

~~~~text
The server-side room management milestone has been reviewed and approved. I will manually commit the verified changes before proceeding.

## Current milestone: Server-side Real-time Messaging

Implement real-time message validation, construction, and room-specific broadcasting using the existing Socket.IO room management.

Do not implement the frontend chat interface yet.

## Before implementation

- Inspect the existing source code.
- Run `git status --short` and `git --no-pager log --oneline -3`.
- Confirm that the room management milestone has been committed and the working tree is clean.
- If the expected commit is missing or unexpected changes exist, stop and report them before modifying files.

## Backend requirements

Implement the following event inside the existing Socket.IO connection handler.

### Event: message:send

Client payload:

```javascript
{
  text: "Hello everyone!"
}
```

Successful acknowledgement:

```javascript
{
  ok: true
}
```

Failed acknowledgement:

```javascript
{
  ok: false,
  error: "Human-readable error message"
}
```

### Membership validation

- Only sockets with an active application room may send messages.
- Retrieve the room name and display name from server-controlled socket.data.
- Verify that the socket is actually a member of the corresponding prefixed Socket.IO room.
- Never trust a client-supplied room name, display name, sender ID, message ID, or timestamp.
- Ignore additional client-supplied metadata.
- Reject sends before joining or after leaving a room.

### Message validation

- Validate the payload before accessing its properties.
- Safely handle omitted payloads, null, undefined, arrays, primitives, and malformed objects.
- Require text to be a string.
- Trim leading and trailing whitespace.
- Reject empty or whitespace-only messages.
- Limit messages to 500 Unicode code points, consistent with the existing display-name validation approach.
- Preserve internal whitespace and line breaks.
- Treat messages as plain text.
- Handle missing or invalid acknowledgement callbacks safely.
- Reuse the existing acknowledge helper where appropriate.

### Message construction

Generate the following message object on the server:

```javascript
{
  id: "server-generated-unique-id",
  roomName: "gaming",
  displayName: "Monesh",
  text: "Hello everyone!",
  sentAt: "ISO-8601 UTC timestamp"
}
```

- Generate IDs using randomUUID from Node's built-in crypto module.
- Generate timestamps using new Date().toISOString().
- Use the normalized room name and validated display name stored on the socket.
- Do not introduce additional dependencies.

### Broadcasting

- Broadcast the constructed message using the `message:new` event.
- Deliver it exclusively to the sender's current application room.
- Include the sender in the broadcast.
- Do not emit a separate message event to the sender.
- Acknowledge successful acceptance after broadcasting.
- Invalid messages must not trigger any broadcast.
- Preserve the existing room joining, switching, leaving, disconnection handling, and health endpoint.

## Verification

Use temporary programmatic Socket.IO clients with the existing installed dependencies.

Use at least three clients: two in the same room and one in a different room.

Verify the following:

1. Sending before joining a room is rejected.
2. A valid message reaches both clients in the same room.
3. The sender receives exactly one copy.
4. A client in a different room receives no message.
5. Message IDs are server-generated and distinct across multiple messages.
6. Timestamps are valid server-generated UTC ISO-8601 values.
7. The message contains the correct normalized room name and display name.
8. Client-supplied room names, display names, IDs, and timestamps cannot override server-controlled values.
9. Leading and trailing whitespace is trimmed.
10. Internal whitespace and line breaks are preserved.
11. Empty, whitespace-only, oversized, non-string, and malformed messages are rejected without broadcasting.
12. Messages containing exactly 500 Unicode code points are accepted.
13. Messages containing 501 Unicode code points are rejected.
14. Missing or invalid acknowledgement callbacks do not crash the server.
15. Sending after leaving a room is rejected.
16. After switching rooms, messages reach only members of the new room.
17. A failed room switch preserves the ability to send to the original room.
18. Multiple messages sent sequentially through one connection arrive in the expected order.
19. Existing room management functionality continues to work.
20. The health endpoint and frontend production build continue to work.

For negative delivery checks, allow a reasonable observation window before concluding that no event was received.

Distinguish successful server acknowledgement from actual observed message delivery.

Do not add debug endpoints or expose internal membership information solely for testing.

Stop all temporary processes after verification.

## Scope restrictions

- Do not modify the React frontend.
- Do not implement message history, database persistence, authentication, typing indicators, read receipts, private messaging, or file sharing.
- Do not add dependencies.
- Do not introduce unnecessary abstractions.
- Do not automatically commit or push changes.

## Expected response

Provide:

1. Summary of changes.
2. Complete contents of the updated server/index.js.
3. Any additional files created or modified.
4. Explanation of message validation and broadcasting logic.
5. Actual verification results for each test requirement.
6. Any errors encountered and how they were resolved.
7. Known limitations and uncertainties.
8. Manual verification instructions.
9. Git diff summary and git status --short output.
10. Suggested Git commit message.

Wait for my approval before proceeding to frontend chat integration.
~~~~

</details>

<details>
<summary>6. Frontend integration</summary>

~~~~text
The server-side real-time messaging milestone has been reviewed and approved. I will manually commit the verified changes before proceeding.

## Current milestone: Frontend Chat Interface and Socket.IO Integration

Implement the functional React frontend for RoomChat using the existing Socket.IO backend.

The goal is a complete, usable real-time chat application that can be demonstrated using multiple browser tabs.

Prioritize correctness and simplicity over visual polish.

## Before implementation

- Inspect all existing frontend and backend source files.
- Run `git status --short` and `git --no-pager log --oneline -3`.
- Confirm that the server-side messaging milestone has been committed and the working tree is clean.
- Stop and report if the expected commit is missing or unexpected changes exist.
- Preserve the existing Socket.IO event contract.

## Frontend requirements

### 1. Connection management

- Preserve the existing shared socket instance and autoConnect: false configuration.
- Preserve React Strict Mode.
- Preserve the connection status indicator.
- Register named event handlers before connecting.
- Remove the exact registered handlers during effect cleanup.
- Prevent duplicate listeners and duplicate message rendering.
- Use Socket.IO's built-in reconnection behavior.

### 2. Room interface

Provide:

- Display name input.
- Room name input.
- Join / Switch Room button.
- Current active room indicator.
- Leave Room button.
- Human-readable validation and operation errors.

Use the existing room:join and room:leave events with acknowledgements.

Maintain a distinction between editable form inputs and confirmed active membership.

Only update confirmed room membership after a successful server acknowledgement.

When joining a different room successfully:

- Update the confirmed active room.
- Clear the previous room's message transcript.
- Clear any unsent message draft.

When joining the same normalized room successfully:

- Preserve the current transcript.
- Update the confirmed display name if it changed.

When a room join is rejected:

- Preserve the existing confirmed membership and transcript.
- Display the server's validation error.

When leaving successfully:

- Clear confirmed membership, transcript, and message draft.
- Preserve the editable display name and room name inputs.

### 3. Message interface

Provide:

- A scrollable message transcript.
- Display name for each message.
- Message text.
- A message input and Send button.
- A simple empty-state message when no messages have been received.

Use a form so pressing Enter can submit a message. If a textarea is used, allow Shift+Enter for a new line.

Use message:send with an acknowledgement.

Receive messages through message:new.

Requirements:

- Render messages using the server-generated ID as the React key.
- Append messages only when receiving message:new.
- Do not use optimistic message insertion.
- Do not append a message again after a successful acknowledgement.
- Render message content as plain React text.
- Never use dangerouslySetInnerHTML.
- Preserve internal whitespace and line breaks when displaying messages.
- Accept messages only for the currently confirmed room.
- Use a ref or another reliable mechanism to avoid stale room state inside socket event handlers.
- Keep the interface responsive while messages arrive.
- Clear the message input after successful acceptance.
- Preserve the draft when a send fails, provided the user is still in the same room and connection session.
- Prevent repeated submissions while a send is pending.

Timestamp formatting and additional visual polish can be deferred to the next milestone.

### 4. Acknowledgement timeouts and connection races

Use a reasonable acknowledgement timeout, such as 5000 milliseconds, for join, leave, and send operations.

Disable relevant controls while membership operations are pending.

Do not allow message sends while disconnected, outside a room, or while a join or leave operation is pending.

Check socket.connected immediately before emitting operations to avoid unintentionally buffering offline actions.

Handle disconnects and stale asynchronous acknowledgements carefully:

- Clear confirmed membership and transcript when disconnected.
- Preserve editable display name and room name inputs.
- Clear the message draft.
- Reset pending operation states.
- Do not automatically rejoin a room after reconnecting.
- Require the user to explicitly join again.
- Ensure callbacks from an earlier connection session cannot restore stale membership or overwrite newer state.
- Do not automatically retry timed-out operations.

A timed-out join or leave acknowledgement creates ambiguous server membership. Do not assume that the server rejected the operation.

For this case, reset the socket connection and local membership state, reconnect, and require the user to join again. Explain this behavior with a user-friendly error.

A timed-out message acknowledgement creates ambiguous delivery. The message may already have been broadcast.

Display an appropriate warning that delivery could not be confirmed. Do not automatically resend the message.

Ensure messages received immediately after a successful room switch are not lost because of delayed React state updates. Update the confirmed room reference synchronously when processing successful acknowledgements.

Keep the implementation straightforward. Avoid introducing a complicated state-management framework.

### 5. Client-side validation

Provide basic client-side validation consistent with the backend:

- Display name: 1 to 32 Unicode code points after trimming.
- Room name: 1 to 40 ASCII letters, digits, hyphens, or underscores after trimming.
- Message: 1 to 500 Unicode code points after trimming.

The server remains the authoritative validator.

Do not use HTML maxLength in a way that conflicts with Unicode code-point limits.

### 6. Basic styling

Add only the CSS necessary to make the interface usable:

- Readable text and form labels.
- Reasonable spacing.
- Visible disabled button states.
- Scrollable message area.
- Basic responsive layout.
- Visible error messages.
- Accessible labels and status indicators.

Do not add a UI library, animations, themes, avatars, or elaborate styling.

## Verification

Run the actual backend and frontend and use real browser tabs wherever possible.

Verify:

1. Both frontend and backend start successfully.
2. Connection status updates correctly.
3. Two browser tabs can join the same room.
4. A third browser tab can join a different room.
5. Messages appear live in both same-room tabs.
6. The sender sees exactly one copy.
7. The different-room tab receives no message.
8. Messages display the correct sender name.
9. Markup-like message text is rendered literally.
10. Internal whitespace and line breaks are preserved.
11. Invalid room names and display names are rejected.
12. Empty and oversized messages are rejected.
13. Switching rooms clears the previous transcript.
14. Rejoining the same normalized room preserves the transcript.
15. A failed room switch preserves the current membership and transcript.
16. Leaving clears membership and transcript.
17. Users cannot send messages without joining a room.
18. Users cannot send while disconnected.
19. Stopping the backend clears active membership and transcript.
20. Restarting the backend reconnects automatically without automatically joining a room.
21. Users can explicitly rejoin and continue chatting after reconnection.
22. Rapid repeated submissions do not cause unintended duplicate sends.
23. Acknowledgement timeouts are handled without permanently disabling controls.
24. A timed-out membership operation resets ambiguous membership safely.
25. Stale callbacks from an earlier connection session cannot restore outdated state.
26. Messages arriving immediately after a room switch are handled correctly.
27. React Strict Mode does not introduce duplicate active listeners.
28. The frontend production build succeeds.
29. Existing backend behavior and health endpoint remain intact.

Use temporary diagnostics or controlled acknowledgement-delay simulations for race conditions where necessary. Do not leave test-only behavior in production source files.

Clearly distinguish actual browser verification, programmatic tests, source inspection, and any checks that could not be performed.

Stop all temporary verification processes.

## Scope restrictions

- Do not add dependencies.
- Do not introduce authentication, databases, persistent message history, typing indicators, read receipts, or private messaging.
- Do not redesign the existing backend unless a genuine integration issue requires it. Explain any necessary backend changes.
- Do not introduce unnecessary abstractions.
- Do not automatically commit or push changes.

## Expected response

Provide:

1. Summary of changes.
2. Complete contents of App.jsx and any new or modified frontend source files.
3. Explanation of the React state and socket lifecycle.
4. Explanation of acknowledgement timeout and stale callback handling.
5. Actual verification results for every applicable test.
6. Errors or bugs encountered and how they were resolved.
7. Known limitations and uncertainties.
8. Manual browser verification instructions.
9. Git diff summary and git status --short output.
10. Suggested Git commit message.

Wait for my approval before proceeding to timestamps and final styling.
~~~~

</details>

<details>
<summary>7. Timestamps and styling</summary>

~~~~text
The frontend chat integration milestone has been reviewed and approved. I will manually commit the verified changes before proceeding.

## Current milestone: Message Timestamps and Final Basic Styling

Improve the presentation and usability of the existing working RoomChat application.

The company's assignment prioritizes functionality over appearance. Keep this milestone small, simple, and focused. Do not redesign the application architecture.

## Before implementation

- Inspect the existing App.jsx, App.css, socket.js, and backend event contract.
- Run `git status --short` and `git --no-pager log --oneline -3`.
- Confirm that the frontend integration milestone has been committed and the working tree is clean.
- Stop and report unexpected changes before modifying files.

## 1. Message timestamps

The backend already includes a server-generated sentAt field containing an ISO-8601 UTC timestamp.

- Display the timestamp alongside each message's display name.
- Format timestamps using the browser's local timezone.
- Use native JavaScript date formatting or Intl.DateTimeFormat.
- Use a readable hours-and-minutes format.
- Prefer a semantic HTML time element with the original timestamp as its dateTime attribute.
- Handle missing or invalid timestamps gracefully.
- Do not generate replacement timestamps on the client.
- Do not add a date formatting dependency.
- Do not change the backend event contract.

## 2. Basic visual improvements

Create a clean, minimal, modern chat interface using the existing plain CSS.

Suggested visual direction:

- Light neutral page background.
- White main application container.
- Clear RoomChat heading.
- Compact connection status indicator with text and a colored status dot.
- Blue primary action buttons.
- Neutral secondary buttons.
- Clear display name and room name inputs.
- Distinct active room header.
- Scrollable message transcript.
- Subtle message containers with sender names and timestamps.
- Clear message composer.
- Visible error messages.
- Small keyboard shortcut hint: Enter to send, Shift+Enter for a new line.
- Responsive layout suitable for desktop and mobile browser widths.

Preserve accessibility, readable contrast, focus indicators, labels, disabled states, and keyboard navigation.

Do not introduce gradients, elaborate animations, external fonts, icon libraries, themes, or unnecessary decorative elements.

Do not identify a message as belonging to the current user solely by comparing display names. Display names are not unique identities.

## 3. Transcript scrolling

Improve the message transcript's scrolling behavior.

- Automatically scroll to the latest message when the user is already near the bottom.
- Do not force the user to the bottom when they have deliberately scrolled upward to read earlier messages.
- Scroll to the latest content when entering a new room.
- Keep the scrolling logic simple.
- Avoid scrolling the entire browser page when only the transcript needs to scroll.

## 4. Preserve existing functionality

Do not break or unnecessarily refactor:

- Socket connection lifecycle.
- React Strict Mode cleanup.
- Confirmed room membership and active room ref.
- Request token handling.
- Pending operation guards.
- Acknowledgement timeouts.
- Message deduplication.
- Server-side validation.
- Room switching and leaving.
- Explicit rejoining after disconnection.
- Enter and Shift+Enter behavior.
- IME composition handling.
- Plain text rendering.

## Verification

Use actual browser testing wherever possible.

Verify:

1. Timestamps display correctly using the existing server-generated sentAt value.
2. Timestamp formatting uses the browser's local timezone.
3. Invalid or missing timestamps do not crash rendering.
4. Messages still arrive live in multiple browser tabs.
5. Room isolation remains intact.
6. The sender receives exactly one rendered copy.
7. New messages automatically scroll into view when the user is near the bottom.
8. New messages do not interrupt a user reading earlier messages.
9. Switching rooms clears the previous transcript and resets scrolling appropriately.
10. Long messages and display names wrap without breaking the layout.
11. Multiline messages preserve their formatting.
12. Desktop and mobile browser widths remain usable without horizontal overflow.
13. Connection, disabled, pending, and error states remain visible.
14. Keyboard controls and accessibility labels continue to work.
15. Backend restart and explicit room rejoining still work.
16. The frontend production build succeeds.
17. Git diff --check passes.

Use temporary diagnostics for timestamp edge cases if needed. Do not leave test-only behavior in production files.

Stop all temporary verification processes.

## Scope restrictions

- No new dependencies.
- No backend changes unless a genuine defect is discovered.
- No authentication, database, persistent history, typing indicators, avatars, or private messaging.
- No major architectural refactoring.
- No automatic commits or pushes.

## Expected response

Provide:

1. Summary of changes.
2. Complete contents of modified frontend source files.
3. Explanation of timestamp formatting.
4. Explanation of transcript scrolling behavior.
5. Actual verification results.
6. Screenshots of the desktop and mobile interface if your environment supports them.
7. Any errors encountered and how they were resolved.
8. Known limitations and uncertainties.
9. Git diff summary and git status --short output.
10. Suggested Git commit message.

Wait for my approval before proceeding to final regression testing and documentation.
~~~~

</details>

<details>
<summary>8. Regression testing</summary>

~~~~text
The timestamps and final styling milestone has been reviewed and approved. I will manually commit the verified changes before proceeding.

## Current milestone: Final Regression Testing and Quality Review

RoomChat's feature development is complete. Do not introduce new product features.

The goal is to ensure the existing application is reliable, reproducible, and ready for the interview demonstration.

## Before implementation

- Inspect the complete repository and existing source files.
- Run `git status --short` and `git --no-pager log --oneline -7`.
- Confirm that the timestamps and styling milestone has been committed.
- Stop and report unexpected changes before modifying files.

## 1. Permanent automated integration tests

Create a small, readable integration test suite using Node.js's built-in `node:test` and `node:assert/strict` modules.

Reuse the existing socket.io-client dependency.

Do not install Jest, Vitest, Playwright, or additional testing dependencies.

Prefer placing the integration tests under client/tests/ so they can resolve the existing Socket.IO client dependency.

Add an appropriate npm test script to client/package.json.

The tests should:

- Start the actual backend in an isolated child process.
- Use a dynamically assigned port, preferably PORT=0, rather than assuming port 3000 is available.
- Wait for confirmed server readiness.
- Connect real Socket.IO clients.
- Use bounded acknowledgement and event timeouts.
- Clean up all clients and child processes even when assertions fail.
- Avoid requiring manually started servers.
- Avoid exposing test-only endpoints or modifying the production event contract.
- Be independently reproducible from a fresh repository checkout after installing dependencies.

Keep the tests straightforward and understandable during a code walkthrough.

## 2. Automated test coverage

Cover the following essential behaviors:

1. Health endpoint returns HTTP 200.
2. Clients connect successfully.
3. Valid room joins succeed.
4. Room names and display names are trimmed and normalized appropriately.
5. Malformed and invalid room join requests are rejected.
6. Messages cannot be sent before joining.
7. Messages reach both the sender and another client in the same room.
8. Messages do not reach clients in a different room.
9. Each intended recipient receives exactly one message.
10. Message IDs and timestamps are generated by the server.
11. Client-supplied metadata cannot override server-controlled metadata.
12. Empty, oversized, and malformed messages are rejected.
13. Unicode message-length boundaries are respected.
14. Switching rooms changes the message destination.
15. Failed room switches preserve existing membership.
16. Leaving prevents further message sends.
17. Repeated room joins do not create duplicate deliveries.
18. Disconnecting and reconnecting does not automatically restore room membership.

Use reasonable negative-delivery observation windows.

Group related assertions where appropriate. Do not create unnecessary repetitive tests.

## 3. Final frontend regression testing

Run the actual application and verify:

- Multiple browser tabs connect successfully.
- Same-room live messaging.
- Different-room isolation.
- Sender receives exactly one copy.
- Room switching and leaving.
- Same-room rejoining preserves the transcript.
- Invalid room and message inputs.
- Local timestamp display.
- Automatic scrolling near the bottom.
- Reading older messages without forced scrolling.
- Multiline and markup-like text rendering.
- Desktop and mobile layouts.
- Backend restart and explicit rejoining.
- No duplicate listeners or unexpected browser console errors during normal operation.
- Existing acknowledgement timeout and stale callback protections.

Clearly distinguish actual browser tests, automated integration tests, source inspection, and unverified behavior.

Do not claim a test passed if it was not executed.

## 4. Final code quality review

Inspect the implementation for:

- Unhandled exceptions.
- Incorrect room membership.
- Cross-room message leakage.
- Duplicate event listeners.
- Duplicate messages.
- Stale asynchronous callbacks.
- Permanently disabled controls.
- Unsafe HTML rendering.
- Accidental offline message buffering.
- Misleading acknowledgement or delivery guarantees.
- Unnecessary dependencies.
- Accidental secrets, environment files, generated files, or debug artifacts.

Review the behavior when a connection drops during a pending message send. Determine whether the user receives an accurate indication of uncertain delivery.

Report genuine defects separately from theoretical limitations and production-scale improvements.

Fix only reproducible defects that materially affect the assignment. Keep any fixes small and explain them.

If a significant architectural change is required, stop and request approval.

## 5. Final build and dependency checks

- Run the permanent automated test suite at least twice.
- Run the frontend production build.
- Run the backend syntax check.
- Run npm audit for both client and server.
- Run git diff --check.
- Verify that all temporary processes have stopped.

Report actual audit findings. Do not blindly run npm audit fix --force.

## Scope restrictions

- No new product features.
- No new dependencies.
- No authentication or database.
- No unnecessary refactoring.
- No README or PROMPTS.md creation yet.
- No automatic commits or pushes.

## Expected response

Provide:

1. Summary of changes.
2. Complete contents of new test files and any modified production source files.
3. Test execution commands.
4. Actual automated test results.
5. Actual browser verification results.
6. Genuine defects discovered, reproduction steps, and fixes.
7. Remaining limitations and unverified behavior.
8. Build and dependency audit results.
9. Git diff summary and git status --short output.
10. Suggested Git commit message.

If production bug fixes were necessary, recommend whether they should be committed separately from the test suite.

Wait for my approval before proceeding to final documentation.
~~~~

</details>

<details>
<summary>9. Final documentation</summary>

~~~~text
The final regression testing milestone and the pending-send disconnect bug fix have been reviewed and approved. I will manually commit both changes separately before proceeding.

## Current milestone: Final Documentation and Repository Submission Preparation

RoomChat's implementation and regression testing are complete. Prepare the repository for submission to the interviewer.

Keep the documentation concise, accurate, professional, and easy to follow. Do not exaggerate the application's capabilities.

## Before implementation

- Inspect the complete repository.
- Run `git status --short` and `git --no-pager log --oneline -10`.
- Confirm that the delivery warning fix and integration test suite have been committed separately.
- Stop and report unexpected changes.

## 1. Create a root README.md

Include the following sections:

### Project overview

Explain that RoomChat is a browser-based real-time chat application with named rooms, built as an AI-assisted interview assignment.

### Features

Document the actual implemented features:

- Join, switch, and leave named chat rooms.
- Real-time room-specific messaging.
- Server-side input validation.
- Server-generated message IDs and timestamps.
- Local timestamp formatting.
- Connection status and automatic reconnection.
- Explicit room rejoining after disconnection.
- Acknowledgement timeout handling.
- Unconfirmed message delivery warnings.
- Responsive interface and intelligent transcript scrolling.

### Technology stack

Explain the purpose of:

- React
- Vite
- Node.js
- Express
- Socket.IO
- Plain CSS
- Node.js built-in test runner

Use actual dependency versions from the repository if versions are mentioned.

### Prerequisites

Specify a compatible Node.js and npm version based on the installed dependencies and their engine requirements.

Distinguish the version used during development from the minimum supported version.

### Installation and running locally

Provide copy-pasteable commands from the repository root.

Use npm ci to install dependencies from the existing lockfiles.

Explain that the frontend and backend must run in separate terminals.

Include the frontend URL, backend port, and health endpoint.

Explain how to stop the development servers.

### Demonstration

Provide a short multi-tab demonstration:

- Join two tabs to gaming.
- Join a third tab to music.
- Send a message and demonstrate room isolation.
- Switch rooms and send another message.
- Demonstrate timestamps and leaving a room.

### Architecture

Briefly explain the relationship between the React client, Vite development proxy, Express HTTP server, and Socket.IO rooms.

Include a small repository structure.

Document the existing Socket.IO event contract, including request payloads, acknowledgements, and the message:new response structure.

### Testing

Document how to execute the permanent integration suite and production build.

Summarize the six automated test groups.

Explain that the test suite starts an isolated backend using a dynamically assigned port and does not require manually running the application.

Distinguish permanent automated tests from temporary browser verification.

### Engineering decisions

Briefly explain:

- Server-controlled room membership and message metadata.
- Rendering messages only from server broadcasts.
- Request tokens and stale callback protection.
- Resetting the connection after ambiguous room membership operations.
- Avoiding automatic message retries.
- Using in-memory rooms without a database.

### Known limitations

Accurately document:

- No authentication or unique user identities.
- No persistent message history.
- No replay of missed messages.
- Best-effort message delivery.
- Acknowledgements confirm server acceptance, not recipient delivery.
- No rate limiting.
- Unbounded client-side transcript.
- Single-server implementation using the default in-memory adapter.
- Development proxy configuration is not a complete production deployment setup.

## 2. Prepare PROMPTS.md

The company optionally requested our AI prompts.

Use actual prompts from the available conversation history where accessible.

Do not invent, reconstruct, or falsely label summarized prompts as verbatim originals.

If the complete original prompts are not accessible, create a clearly labelled milestone summary and placeholders where I can paste the original prompts.

Document:

- Initial architecture planning.
- Project scaffolding.
- Socket.IO connection management.
- Room management and validation.
- Real-time messaging.
- Frontend integration.
- Timestamps and styling.
- Regression testing.
- Final documentation.

Explain the workflow:

- ChatGPT assisted with planning, prompts, and code review.
- Codex implemented changes and executed verification.
- The developer directed the milestones, reviewed results, and manually committed changes.

Do not claim manual tests or human reviews that cannot be confirmed.

## 3. AI-assisted development reflection

Include a concise section in PROMPTS.md describing genuine development observations.

Specifically document the reproduced pending-send disconnect defect:

- The server broadcast a message but withheld acknowledgement.
- The sender disconnected.
- The recipient received the message.
- The original frontend failed to show a delivery uncertainty warning.
- Regression testing reproduced the defect.
- The fix recorded the pending operation type and preserved an appropriate warning through reconnect.

Distinguish this confirmed implementation defect from:

- Dependency installation and audit issues.
- Development process cleanup issues.
- Proactively identified race conditions.
- Intentional scope limitations.

Mention what could be improved and which parts remain uncertain.

Do not manufacture additional AI mistakes.

## 4. Repository submission readiness

Inspect the repository for:

- Accidental secrets.
- Environment files.
- node_modules.
- Build output.
- Debug artifacts.
- Temporary test files.
- Unnecessary generated files.
- Missing lockfiles.
- Missing setup instructions.

Check the tracked file list and Git history.

Verify that the documented installation, test, and build commands match the actual package scripts.

Do not delete unrelated files outside the repository.

## 5. Verification

- Run the permanent integration tests.
- Run the frontend production build.
- Run git diff --check.
- Confirm the documentation matches the current implementation.
- Stop temporary processes.

## Scope restrictions

- Documentation changes only.
- Do not modify application behavior.
- Do not install new dependencies.
- Do not create presentation slides yet.
- Do not create or publish a remote repository.
- Do not automatically commit or push.
- Do not fabricate prompts, test results, or development history.

## Expected response

Provide:

1. Summary of documentation changes.
2. Complete README.md.
3. Complete PROMPTS.md.
4. Any missing original prompts or information that I need to supply.
5. Repository submission readiness review.
6. Actual verification results.
7. Remaining limitations.
8. Git diff summary and git status --short output.
9. Suggested Git commit message.

Wait for my approval before committing or proceeding to presentation preparation.
~~~~

</details>
