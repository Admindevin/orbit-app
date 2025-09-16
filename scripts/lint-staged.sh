#!/bin/bash

set -e

# This script runs linting on staged files

STAGED_FILES=$(git diff --cached --name-only --diff-filter=ACM | grep -E '\.(ts|tsx|js|jsx|css|scss)$' | tr '\n' ' ')

if [ -z "$STAGED_FILES" ]; then
    echo "No staged files to lint"
    exit 0
fi

echo "Linting staged files: $STAGED_FILES"

# Run ESLint
./node_modules/.bin/eslint $STAGED_FILES --fix --max-warnings=0

# Run Prettier
./node_modules/.bin/prettier --write $STAGED_FILES

# Add fixed files back to staging
git add $STAGED_FILES

echo "Linting completed successfully"