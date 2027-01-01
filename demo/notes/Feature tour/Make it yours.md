# Make it yours

## Choose a theme

Press `Ctrl+P`, type *theme* and press Enter. Go through the list with the arrows: each theme is shown at once. `Enter` keeps it, and `Escape` brings the old look back.

| Theme | For |
|---|---|
| Bloodsidian | The look the app comes with |
| Daylight | A bright room |
| Warm paper | Long reading |
| Soft dark | Evenings |
| High contrast | Letters that stand out most |
| Blood | Black and red |

Charts, diagrams and code change their colours too:

```mermaid
flowchart LR
    Day[Daylight] --> You[You]:::key
    Night[Soft dark] --> You
```

```python
def theme(hour):
    return "Daylight" if 7 <= hour < 19 else "Soft dark"
```

## Take it back

`Ctrl+Shift+L` lists every change of the look. `Ctrl+Alt+Z` takes back the last one, and `Ctrl+Alt+0` brings back the default.

> [!note] Only in the Linux app
> Themes of your own, as files that you can share, and following the light and dark of your desktop.

Next: [[Writing with ease]]
