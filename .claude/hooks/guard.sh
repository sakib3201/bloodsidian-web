#!/usr/bin/env bash
# Looks at a command before Claude Code runs it. The git hooks do the real work; this catches what goes around them or around the user.
set -uo pipefail
command=$(jq -er '.tool_input.command // ""') || { echo "guard: cannot read the command" >&2; exit 2; }
# The text of a here-document and words in quotes, such as a commit's message, are no commands.
bare=$(printf '%s\n' "$command" | awk '
    end != "" { line = $0; sub(/^\t+/, "", line); if (line == end) end = ""; next }
    { print }
    match($0, /<<-?[ ]*["\047]?[A-Za-z_]+/) { end = substr($0, RSTART, RLENGTH); gsub(/[^A-Za-z_]/, "", end) }
' | tr '\n' ';' | sed -E "s/'[^']*'//g; s/\"[^\"]*\"//g")
say() {
    jq -n --arg d "$1" --arg why "$2" '{hookSpecificOutput: {hookEventName: "PreToolUse", permissionDecision: $d, permissionDecisionReason: $why}}'
    exit 0
}
has() { printf '%s' "$bare" | grep -qE -e "$1"; }
git='(^|[;&|( ])git( +-[Cc] +[^ ;|&]+)* +'
has "${git}push[^;|&]* (-f|--force[a-z-]*|--mirror|--delete|-d|\+[^ ]+)( |=|;|$)" && say deny "Never force or delete on the server. Fetch, merge, and push normally."
has "${git}(commit|push|merge)[^;|&]* --no-verify" && say deny "The git hooks are not skipped. Find out why they stop you."
hooks=$(printf '%s' "$bare" | sed -E 's/core\.hooksPath[ =]+\.githooks//g')
printf '%s' "$hooks" | grep -qE -e 'core\.hooksPath(=| +[^ ;|&)>])|--unset[a-z-]* +core\.hooksPath' && say deny "The git hooks stay on."
if has "${git}push"; then
    onto=$(git -C "${CLAUDE_PROJECT_DIR:-.}" symbolic-ref --quiet --short HEAD 2>/dev/null)
    # Without a name, a push takes the branch that is checked out.
    if has "${git}push[^;|&]*[ :/]main( |;|$)" || has "${git}push[^;|&]* --all" || { [ "$onto" = main ] && has "${git}push( +-[^ ;|&]+)*( +origin)?( *[;|&]| *$)"; }; then
        say ask "This pushes main. Agents do that only for a release that Sakib asked for."
    fi
fi
has 'ALLOW_(MAIN|GENERATED)=' && say ask "This tells a guardrail to look away. It is right only for what Sakib asked for."
has "${git}(reset +--hard|clean +-[a-z]*f|checkout +(-- +)?\.( |;|$)|restore +\.( |;|$)|branch +-D|stash +(drop|clear))" && say ask "This throws away work that cannot be brought back."
printf '%s' "$command" | grep -qE 'bloodsidian [^;|&]*(sakibs_obsidian|~/notes)[^;|&]*--edit|--edit[^;|&]*sakibs_obsidian' && say deny "Never open a real vault for writing. Use: just try-edit"
exit 0
