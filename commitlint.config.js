module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [
      2,
      'always',
      [
        'feat',     // New feature
        'fix',      // Bug fix
        'docs',     // Documentation only
        'style',    // Formatting, no logic change
        'refactor', // Code change, not feat/fix
        'perf',     // Performance improvement
        'test',     // Adding or updating tests
        'chore',    // Build, tooling, config
        'ci',       // CI/CD changes
        'revert',   // Reverts a previous commit
        'wip',      // Work in progress (squash before merging)
      ],
    ],
    'subject-case': [2, 'always', 'lower-case'],
    'header-max-length': [2, 'always', 100],
  },
};
