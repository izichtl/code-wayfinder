# Code Wayfinder

> **Architectural Navigation & Living Documentation for VS Code.**

**Code Wayfinder** transforms how you navigate through large codebases. Inspired by architectural wayfinding concepts, it allows you to create visual and navigable "Waypoints" directly in your code, automatically generating always up-to-date documentation ("As-Built").

---

## Key Features

- **Visual Highlighting:** Lines marked with `@waypoint` get immediate highlighting (colored background) in the editor and markers in the scroll ruler.
- **Global Navigation:** A dedicated sidebar panel lists all project waypoints, allowing quick "teleportation" to critical functions.
- **Heat Map:** Folders and files containing waypoints receive visual indicators ("Badges") in the native File Explorer.
- **Automatic Documentation:** Generates a complete `WAYFINDER.md` file with a single command, including author and Git branch information.
- **Hierarchical Customization:** Support for global (user) or project-specific color settings (`wayfinder.json`).

---

## Syntax and Usage

To create a waypoint, simply add a comment starting with `// @waypoint`. The system supports additional tags to enrich the documentation.

### Complete Example

```javascript
// @waypoint User Authentication
// @desc Validates credentials, generates JWT token and initiates session.
// @params email (string) - Corporate email
// @params password (string) - Encrypted password
// @return Promise<SessionData>
export async function login(email, password) {
  // ... function logic
}
```

### Supported Tags

| Tag                | Description                                                     |
| :----------------- | :-------------------------------------------------------------- |
| `@waypoint <Name>` | Creates the visual waypoint and adds it to the navigation tree. |
| `@desc <Text>`     | Adds a detailed description in the generated documentation.     |
| `@params <Text>`   | Documents input parameters.                                     |
| `@return <Text>`   | Documents the function return.                                  |

---

## Configuration and Colors

Code Wayfinder uses a hierarchy system to define colors. It respects the following priority order:

1.  **Project File** (`wayfinder.json` at the root) - _Highest Priority_
2.  **User Settings** (VS Code Settings)
3.  **Theme Default** (Purple/Lavender)

### 1. Project Configuration (Recommended for Teams)

Create a `wayfinder.json` file at the root of your project to standardize colors for everyone working on it.

```json
{
  "backgroundColor": "#ceaafd",
  "borderColor": "#ceaafd",
  "rulerColor": "#D8B4E2",
  "fontColor": "#f8f8ff"
}
```

### 2. Personal Configuration

You can also configure your global preferences in VS Code (`Ctrl + ,` or `Cmd + ,` on Mac) by searching for **"Wayfinder"**.

---

## Documentation Generator (As-Built)

Forget outdated documentation. Code Wayfinder scans your code and generates a formatted Markdown file.

1.  Open the Command Palette (`Ctrl+Shift+P` or `Cmd+Shift+P`).
2.  Type and select: **Wayfinder: Generate Documentation (As-Built)**.
3.  A `WAYFINDER.md` file will be created/updated at the project root.

**What it captures:**

- User name (via Git or Operating System).
- Current Git branch (e.g., `feature/new-login`).
- Generation date and time.
- All waypoints grouped by file.

---

## Installation

Since this is a local/private extension:

1.  Make sure you have the generated `.vsix` file.
2.  In VS Code, go to the **Extensions** tab.
3.  Click on the `...` menu (More Actions) at the top of the sidebar.
4.  Select **Install from VSIX...**
5.  Choose the `code-wayfinder-x.x.x.vsix` file.

---

> _Architecture is the art of organizing space. Code Wayfinder is the art of organizing code._
