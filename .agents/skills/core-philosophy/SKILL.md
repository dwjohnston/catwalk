---
name: core-philosophy
description: For setting up new projects, or marking architectural decisions about an application
---

## ☝️ Note: This guide is written for TypeScript

The maintainer uses TypeScript to create their projects, and as such the guide includes a lot of TypeScript specific references. 

However, the principles here are applicable generally, so interpret them for the  



## Get your end to end deployment to production sorted first

- Get your CI servers, deployment strategy, artifact publishing, all of that sorted _first_. 

**Rationale** This stuff is harder than you think, better to get it out the way with first, and then refined as you develop the actual application functionality. 

## Artifact versioning

See the github-actions-docs-and-changesets-skill

Use changesets. 

Merge to main = does not deploy or publish anything, by default. 
  - A 'live' deploy or publish can be opted into 

There are two prerelease tags: 
  - 'preview' - applies to a PR _before_ it is merged to main 
    - Can we created by commenting `/preview` 
  - 'rc' - a prerelease of main _as it currently is_


## Docs 

See the github-actions-docs-and-changesets-skill


Previous versions of the docs are accessible by a dropdown selector 

- The site publishes docs for each stable release tag. RC and preview tags are skipped.
- So a docs change only goes live with a release. To fix the published docs, add a patch changeset.
- All versions published 
- Tags with identical docs share one build at the oldest tag's URL. Newer tags redirect to it, and the group gets one entry in the version switcher. The package.json version doesn't count when comparing docs.
- While in 0.x.x mode, 0.x.x docs are published. When 1+ is released, the 0.x.x docs go away.

## CI Metrics

- Measure the time important steps of the pipelines is taking
  - Each individual test
  - Lint, type checking etc. 
- Have these published to a pipeline


**Rationale** You want to see the slow creep up of build times on a chart, get a clear picture of things. 

## No ambient non-determistic behaviour 


- No Date.now(), no Math.random(), no setTimeout(), no .toLocaleString() etc 
  - These _must_ be injected with formal dependency injection 
  - Use a linter to ban these functions, except where they are injected. 

- Prefer pure DI by default. Adopt a DI framework when pure DI becomes painful.

### Exception: Loggers, Telemetry 

- Loggers and telemetry, things that need to instantiate _before_ the application does, can refer env vars directly.
- CI pipelines can access env vars directly

## No synchronous io 

- Ban `fs.sync` `Bun.spawnSync` etc. 

Synchronous IO is thread blocking. 

Even if it's a simple script that isn't going to be time consuming, it's simple enough to just use async io. 

## Database roles/credentials

Applications should only need the access the need for _routine_ behaviour. Things like modifying columns etc, should be considered _exceptional_ behaviour that requires a different role. 

Applications that do routine reading/writing of data should assume that the tables and their columns already exist. 

For example, say we have an application that is recording CI metrics in a database, there will be two roles: 

- Metrics writer - INSERT 
- Metrics reader - SELECT 

When this application is initialised, or during a major change migration new tables, new columns might need to be added. 

In this case a a intialised/migration script should be run with a seperate admin role.  

As such 'create table if it doesn't exist' functionality should not be included in regular application behaviour. 

**Rationale** Limit the blast radius that an application can make if a mistake or malicious activity occurs. 

## Humans.md

The root of any repo as the [HUMANS.md instruction](./references//HUMANS.humans.md)/.  

Humans.md should be enforced with a CODEOWNERS file. 


## Folder structure 

```
HUMANS.md 
AGENTS.md   #@HUMANS.md
scripts/
src/ 
   services/
      ServiceName/
          ServiceName.ts
          ServiceName.test.ts
          FakeServiceName.ts
          FakeServiceName.proposed.test.ts
          FakeServiceName.humans.test.ts
          FakeServiceName.comprehensive.test.ts
    domain/
        domainItem/
            domainItem.ts
            domainItem.test.ts
            domainItem.humans.ts
project-md/
  index.md
  human-safe-space/
  scratch-pad/
  ideation/
  delivery/

```

Services are always PascalCase and class based. 

Agents _NEVER_ create a .humans.test.ts. 
When creating a new service etc, they create a 'proposed.test.ts' which what would _become_ the humans.test.ts. 

If a humans.test.ts already exists, they follow the patterns established in that in .comprehensive.test.ts. 

If the tests are not following the conventions (because it's something else, they do it in regular .test.ts).

### Project-md 

All md files  in project.md compose up to create the index.md file.

Markdown files have title, description headers and these are used to compose the index file. 

HUMANS files are composed up into the index.md file too. 


#### Human Safe Space

Documentation here is to be considered canonical.

This is commonly architecture type documentation. 

The user maybe asking you to modify or create new architecture documentation. The `ideation` folder is the right place to do this work.  

#### Scratch Pad 

This is a free form scratch pad for conducting experiments in, that the user wants version controlled. 

If the user says 'write in the scratch pad' then this is the directory to use. 

If the user uses the term 'temp' they mean the `/tmp` directory. 


#### Delivery 

If the user is using Ralph loop to delivery work, it is tracked here. 

Do not use this directory unless explicitly instructed to. 


