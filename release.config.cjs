module.exports = {
    branches: ['main', 'next'],
    plugins: [
        [
            '@semantic-release/commit-analyzer',
            {
                preset: 'angular',
                releaseRules: [
                    { type: 'docs', scope: 'README', release: 'patch' },
                    { type: 'refactor', release: 'patch' },
                    { type: 'style', release: 'patch' },
                    { type: 'ci', release: 'patch' },
                ],
            },
        ],
        '@semantic-release/release-notes-generator',
        ['@semantic-release/changelog', { changelogFile: 'CHANGELOG.md' }],
        '@semantic-release/npm',
        ['@semantic-release/git', { assets: ['CHANGELOG.md', 'package.json'] }],
        '@semantic-release/github',
    ],
};
