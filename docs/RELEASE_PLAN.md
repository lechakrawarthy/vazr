# npm release process

Vazr uses npm Trusted Publishing with GitHub Actions. The workflow stages the package for approval by a maintainer.

## Trusted publisher

In the npm settings for `@lechakrawarthy/vazr`, add a GitHub Actions trusted publisher with owner `lechakrawarthy`, repository `vazr`, and workflow file `publish.yml`. Leave direct publishing and dist-tag management unchecked. The workflow uses OIDC with the `id-token: write` permission.

## Release

1. Update the package version and changelog on the release branch. Verify that the tests pass.
2. Push a matching version tag, such as `v1.6.3`. The Publish workflow runs tests and stages the package. Running the workflow on a branch previews the package contents.
3. Review the version under **Staged Packages** on npmjs.com and approve it with two-factor authentication.
4. Verify that the expected version is published and that npm shows its provenance.

```sh
npm view @lechakrawarthy/vazr dist-tags.latest
npm view @lechakrawarthy/vazr@1.6.3 dist.attestations --json
```

If staging fails, check the workflow file name and repository in the npm trusted publisher settings. If the package is already staged, review that entry before retrying.

See [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/) and [staged publishing](https://docs.npmjs.com/staged-publishing/).
