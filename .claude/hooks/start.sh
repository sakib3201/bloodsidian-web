#!/usr/bin/env bash
# What a new session should know about the state of the repository, in two lines at most.
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
branch=$(git symbolic-ref --quiet --short HEAD || echo "no branch")
echo "Branch: $branch, $(git status --porcelain | wc -l) changed files, $(git rev-list --count main..develop 2>/dev/null || echo '?') commits on develop that are not on main."
[ "$branch" = main ] && echo "Work starts on a branch from develop, not on main."
[ "$(git config core.hooksPath)" = .githooks ] || echo "The git hooks are off. Turn them on with: git config core.hooksPath .githooks"
exit 0
