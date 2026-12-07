const { AwsCdkConstructLibrary } = require('projen/lib/awscdk');
const { NpmAccess } = require('projen/lib/javascript');
const CDK_VERSION = '2.207.0';
const project = new AwsCdkConstructLibrary({
  author: 'Bharat Parmar',
  authorAddress: 'bharat.parmar@smallcase.com',
  cdkVersion: `${CDK_VERSION}`,
  cdkVersionPinning: false,
  constructsVersion: '10.0.5',
  constructsVersionPinning: false,
  releaseWorkflow: true,
  defaultReleaseBranch: 'main',
  release: true,
  packageName: '@smallcase/cdk-vpc-module',
  name: '@smallcase/cdk-vpc-module',
  repositoryUrl: 'https://github.com/smallcase/cdk-vpc-module.git',
  devDeps: [
    `aws-cdk-lib@${CDK_VERSION}`,
  ],
  peerDeps: [
    `aws-cdk-lib@${CDK_VERSION}`,
  ],
  npmAccess: NpmAccess.PUBLIC,
  releaseToNpm: true,
  publishToPypi: {
    distName: 'cdk-vpc-module',
    module: 'cdk_vpc_module',
  },
  releaseEveryCommit: true,
  licensed: true, /* Indicates if a license should be added. */
  dependabot: false, /* Include dependabot configuration. */
  mergify: false, /* Adds mergify configuration. */
  pullRequestTemplate: true, /* Include a GitHub pull request template. */
  // deps: [],                /* Runtime dependencies of this module. */
  // description: undefined,  /* The description is just a string that helps people understand the purpose of the package. */
  // devDeps: [],             /* Build dependencies for this module. */
  // packageName: undefined,  /* The "name" in package.json. */
});
project.gitignore.addPatterns('.DS_Store');
// Pin GitHub Actions to commit SHAs (org GitHub Actions security rollout).
// projen writes these into every generated workflow.
const ACTION_PINS = {
  'actions/checkout': 'd23441a48e516b6c34aea4fa41551a30e30af803', // v6.1.0
  'actions/download-artifact': '9000827ccba6bdab643e8b6fd33ac0654aef8333', // v8.0.2
  'actions/setup-node': '249970729cb0ef3589644e2896645e5dc5ba9c38', // v6.5.0
  'actions/setup-python': '6d4fd22b20465ccc0f7354476588e8df7c9ca0e0', // v7.1.0
  'actions/upload-artifact': 'cf430e030ddbb5b0abf93d22962f4752f3646cd9', // v7.0.2
  'amannn/action-semantic-pull-request': '2252a14e810aa9b85c2d560bd7070c802206ecf6', // v6.1.2
  'peter-evans/create-pull-request': '3ffccacd46053766916f087ce41d627c0b8cf2d1', // v8.1.3
};
for (const [action, sha] of Object.entries(ACTION_PINS)) {
  project.github?.actions.set(action, `${action}@${sha}`);
}

// GitHub blocks `pull_request_target` on public repositories by default, so run the
// PR title lint on `pull_request` instead (it only reads the PR title).
const prLint = project.github?.tryFindWorkflow('pull-request-lint')?.file;
prLint?.addOverride('on.pull_request', {
  types: ['labeled', 'opened', 'synchronize', 'reopened', 'ready_for_review', 'edited'],
});
prLint?.addDeletionOverride('on.pull_request_target');

project.synth();
