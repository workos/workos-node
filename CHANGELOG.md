# Changelog

## [12.7.0](https://github.com/workos/workos-node/compare/v12.6.0...v12.7.0) (2026-12-22)


### Features

* **agents:** add resource option to mintToken and support grant-shaped access token claims ([#1825](https://github.com/workos/workos-node/issues/1825)) ([dbd716c](https://github.com/workos/workos-node/commit/dbd716cf90de3c45906d50c3085d34c658c7194d))
* **audit-logs:** Allow events without an occurrence timestamp ([#1751](https://github.com/workos/workos-node/issues/1751)) ([6e18bdd](https://github.com/workos/workos-node/commit/6e18bdd9b6a270be3eabf4b200df85586ab2e40b))


### Bug Fixes

* **admin-portal:** support the agent_issuer_trust link intent ([#1824](https://github.com/workos/workos-node/issues/1824)) ([7fd8b66](https://github.com/workos/workos-node/commit/7fd8b66cbc4ce915d48f05c549a3fc18e388db25))
* **directory-sync:** Type directory organizationId as required ([#1801](https://github.com/workos/workos-node/issues/1801)) ([e118574](https://github.com/workos/workos-node/commit/e11857420c9ccf67f6c4c18ba31fa37c2847c5e0))
* **fetch-client:** read response headers via the Headers iterator ([#1805](https://github.com/workos/workos-node/issues/1805)) ([39a7b93](https://github.com/workos/workos-node/commit/39a7b93a251ce7d4bb9d8c608d7dd7311444a672))

## [12.6.0](https://github.com/workos/workos-node/compare/v12.5.0...v12.6.0) (2026-12-14)


### Features

* export the SubjectProfile type for the sub_profile claim ([#1798](https://github.com/workos/workos-node/issues/1798)) ([cfc010a](https://github.com/workos/workos-node/commit/cfc010afa7e8c735614d5a515a5262cb8890fed8))


### Bug Fixes

* **webhooks:** validate the deserialized event shape in constructEvent ([#1800](https://github.com/workos/workos-node/issues/1800)) ([1c62227](https://github.com/workos/workos-node/commit/1c622273c87fdd6fc08ef788dc40baec8a80cf34))

## [12.5.0](https://github.com/workos/workos-node/compare/v12.4.2...v12.5.0) (2026-12-10)


### Features

* add deleteWithResponse for a DELETE endpoint that returns a body ([#1786](https://github.com/workos/workos-node/issues/1786)) ([74948dc](https://github.com/workos/workos-node/commit/74948dcafd1afd025e842a83a96a32db0e890553))
* **connect:** Add getAuthorizationUrl and getAuthorizationUrlWithPKCE ([#1770](https://github.com/workos/workos-node/issues/1770)) ([0702485](https://github.com/workos/workos-node/commit/07024856952820d3d4df2b718c22b45fb6319612))
* **pipes:** Support provider configuration and OAuth updates ([#1783](https://github.com/workos/workos-node/issues/1783)) ([61f4f43](https://github.com/workos/workos-node/commit/61f4f4325426ccaa1cdf9888b9203dd5eb8b182e))
* **radar:** Add signalsId to createAttempt ([#1785](https://github.com/workos/workos-node/issues/1785)) ([f3c52d0](https://github.com/workos/workos-node/commit/f3c52d088b90382ed5b00d3a59907d766b4315bd))
* Read API host from WORKOS_API_HOSTNAME, WORKOS_API_PORT and WORKOS_API_HTTPS ([#1767](https://github.com/workos/workos-node/issues/1767)) ([0859aaf](https://github.com/workos/workos-node/commit/0859aaf5a5c70ef380c287625189038a9576d539))
* **workload-identity:** Add workload identity federation ([#1772](https://github.com/workos/workos-node/issues/1772)) ([42316d2](https://github.com/workos/workos-node/commit/42316d2cb56f141a4f16a10103c85d675693e1bb))


### Bug Fixes

* **directory-sync:** Type organizationId as non-nullable ([#1784](https://github.com/workos/workos-node/issues/1784)) ([795c386](https://github.com/workos/workos-node/commit/795c386a755fdc8e8124f597f7e693aa2a9df015))
* **feature-flags:** reject non-finite polling intervals ([#1774](https://github.com/workos/workos-node/issues/1774)) ([fd752de](https://github.com/workos/workos-node/commit/fd752de3c71758c0935da712f80cffc97cab5b54))
* **webhooks:** validate decoded payload shape in constructEvent ([#1771](https://github.com/workos/workos-node/issues/1771)) ([7819469](https://github.com/workos/workos-node/commit/78194695f254bb69b233f5fdf2bb4f9d12a807cb))

## [12.4.2](https://github.com/workos/workos-node/compare/v12.4.1...v12.4.2) (2026-12-04)


### Bug Fixes

* accept any JWT algorithm the JWKS can verify ([#1780](https://github.com/workos/workos-node/issues/1780)) ([71033fc](https://github.com/workos/workos-node/commit/71033fcb31e6ea796436793ca383026348da35f9))
* add Google OIDC connection type ([#1782](https://github.com/workos/workos-node/issues/1782)) ([744a19d](https://github.com/workos/workos-node/commit/744a19db858f3aa706c393fae389a800667c500a))

## [12.4.1](https://github.com/workos/workos-node/compare/v12.4.0...v12.4.1) (2026-11-30)


### Bug Fixes

* enforce explicit JWT algorithm allowlist in token verification ([#1775](https://github.com/workos/workos-node/issues/1775)) ([0689c06](https://github.com/workos/workos-node/commit/0689c0627c9bdae88eed925c4db6e899b5013235))

## [12.4.0](https://github.com/workos/workos-node/compare/v12.3.0...v12.4.0) (2026-11-19)


### Features

* **sso:** Add authorizeLogout for RP-initiated Single Logout ([#1769](https://github.com/workos/workos-node/issues/1769)) ([629b3f0](https://github.com/workos/workos-node/commit/629b3f08338d1f9d997aecfc93f79f8772fe53db))
* **sso:** Add state filter to listConnections ([#1763](https://github.com/workos/workos-node/issues/1763)) ([f85e8be](https://github.com/workos/workos-node/commit/f85e8be8a6bd97bc875a596b19b5c3875f72ed9f))

## [12.3.0](https://github.com/workos/workos-node/compare/v12.2.0...v12.3.0) (2026-11-13)


### Features

* **admin-portal:** Add revokeLink and externalUserId on generateLink ([#1727](https://github.com/workos/workos-node/issues/1727)) ([0bb0f74](https://github.com/workos/workos-node/commit/0bb0f7442f79f4db43aa433a2b2e85b73da3cc91))
* **directory-sync:** Add directory-scoped user and group reads ([#1759](https://github.com/workos/workos-node/issues/1759)) ([6e536f1](https://github.com/workos/workos-node/commit/6e536f1134e91eab6b8d354ae788e6400b525f9b))
* **feature-flags:** Align rule and target management with API contracts ([#1719](https://github.com/workos/workos-node/issues/1719)) ([95dd36d](https://github.com/workos/workos-node/commit/95dd36dbfbc5b0f112e34c1465b5294800654c2a))
* **user-management:** Add authorized application endpoints ([#1755](https://github.com/workos/workos-node/issues/1755)) ([9cf0d47](https://github.com/workos/workos-node/commit/9cf0d47e757c54c4410bde7577720cd8541e9022))


### Bug Fixes

* Add expiresAt support to createOrganizationApiKey ([#1761](https://github.com/workos/workos-node/issues/1761)) ([1e10145](https://github.com/workos/workos-node/commit/1e101454337a4118ba02d155c8d3b67c6e57dd79))
* don't follow redirects on API requests ([#1752](https://github.com/workos/workos-node/issues/1752)) ([0721b48](https://github.com/workos/workos-node/commit/0721b485d414f00101cca5d003080c52debe2570))
* **feature-flags:** Report poll timeouts and cancel abandoned requests ([#1754](https://github.com/workos/workos-node/issues/1754)) ([5934756](https://github.com/workos/workos-node/commit/593475687487797ad4a5b2c41181d79db7da2d7d))
* **user-management:** Build logout URLs for expired sessions; `getLogoutUrl()` no longer throws `invalid_jwt` when the access token has expired ([#1756](https://github.com/workos/workos-node/issues/1756)) ([a54e4e0](https://github.com/workos/workos-node/commit/a54e4e0674101ef4749b03e33d1e8696068af596))
* **user-management:** Make membership organization names optional; TypeScript code that reads `organizationName` as a `string` must now handle `undefined` ([#1757](https://github.com/workos/workos-node/issues/1757)) ([7792588](https://github.com/workos/workos-node/commit/7792588021cecd6cc182bbd3e244ff4a5077cc52))

## [12.2.0](https://github.com/workos/workos-node/compare/v12.1.0...v12.2.0) (2026-11-04)


### Features

* **connect:** add exchangeToken for RFC 8693 token exchange ([#1741](https://github.com/workos/workos-node/issues/1741)) ([fbb9a06](https://github.com/workos/workos-node/commit/fbb9a06fb9632f1fa547f244b8175be32a0b02dc))
* **pipes:** Return state from authorizeDataIntegration ([#1750](https://github.com/workos/workos-node/issues/1750)) ([fcc2777](https://github.com/workos/workos-node/commit/fcc2777e3e086182d3264373f1dd305da5c38c29))


### Bug Fixes

* **events:** Remove the unsupported order option from listEvents ([#1747](https://github.com/workos/workos-node/issues/1747)) ([0222f79](https://github.com/workos/workos-node/commit/0222f79c343f60706fb5c35059a089e65537d175))
* Reuse the first page in autoPagination ([#1748](https://github.com/workos/workos-node/issues/1748)) ([51b6f0b](https://github.com/workos/workos-node/commit/51b6f0b736fde81faccfbcde757e6d2f341c7a52))
* **user-management:** Reject non-user access tokens in session cookies ([#1753](https://github.com/workos/workos-node/issues/1753)) ([fab1ea5](https://github.com/workos/workos-node/commit/fab1ea594ba78bb8558eebc47a6c5da809da1082))

## [12.1.0](https://github.com/workos/workos-node/compare/v12.0.0...v12.1.0) (2026-10-30)


### Features

* **pipes:** regenerate Pipes from the spec and add finishConnection ([#1745](https://github.com/workos/workos-node/issues/1745)) ([7e19feb](https://github.com/workos/workos-node/commit/7e19feb24273a10717c17799a75ece29a63d7669))


### Bug Fixes

* detect Bun and Deno before Node ([#1744](https://github.com/workos/workos-node/issues/1744)) ([432d507](https://github.com/workos/workos-node/commit/432d507d4e37066e958e9ae6b6e6dd0763c4d680))
* **widgets:** Add missing widget token scopes ([#1742](https://github.com/workos/workos-node/issues/1742)) ([f8b771d](https://github.com/workos/workos-node/commit/f8b771d1a14d2ab4d8ae5175e622020d1caddf72))

## [12.0.0](https://github.com/workos/workos-node/compare/v11.0.0...v12.0.0) (2026-10-23)


### ⚠ BREAKING CHANGES

* **sso:** Make nullable Profile fields nullable instead of optional ([#1737](https://github.com/workos/workos-node/issues/1737))
* **events:** Add the 28 event types the spec defines but the SDK lacked ([#1739](https://github.com/workos/workos-node/issues/1739))
* Deserialize API timestamps as Date objects ([#1736](https://github.com/workos/workos-node/issues/1736))
* **vault:** Remove stale duplicate object interfaces ([#1738](https://github.com/workos/workos-node/issues/1738))
* Align enum and nullable types with the API spec ([#1735](https://github.com/workos/workos-node/issues/1735))
* **events:** Add UnknownEvent to the Event union ([#1734](https://github.com/workos/workos-node/issues/1734))
* **admin-portal:** Rename adminEmails to itContactEmails ([#1730](https://github.com/workos/workos-node/issues/1730))
* Port DirectorySync to oagen ([#1626](https://github.com/workos/workos-node/issues/1626))
* **feature-flags:** Evaluate ordered targeting rules ([#1717](https://github.com/workos/workos-node/issues/1717))

### Features

* Add widgets:pipes:manage to WidgetScope type ([#1609](https://github.com/workos/workos-node/issues/1609)) ([aa38974](https://github.com/workos/workos-node/commit/aa38974ef2a36e891470c0dbf18b05aafca9b3dd))
* **admin-portal:** Rename adminEmails to itContactEmails ([#1730](https://github.com/workos/workos-node/issues/1730)) ([e988e79](https://github.com/workos/workos-node/commit/e988e79b6cfec8fff24111fa5f93456a6405f102))
* Deserialize API timestamps as Date objects ([#1736](https://github.com/workos/workos-node/issues/1736)) ([5457d95](https://github.com/workos/workos-node/commit/5457d951e2c36920469036969efdece7e37c9a88))
* **events:** Add the 28 event types the spec defines but the SDK lacked ([#1739](https://github.com/workos/workos-node/issues/1739)) ([b9ffc7e](https://github.com/workos/workos-node/commit/b9ffc7e06a4c6a1f7a04ccbb34b9cdafa8f3d097))
* **events:** Add UnknownEvent to the Event union ([#1734](https://github.com/workos/workos-node/issues/1734)) ([a6b9c3d](https://github.com/workos/workos-node/commit/a6b9c3ddcb582559db477a1d93549f83f3ab296a))
* **events:** Type agent blueprint, instance and registration events ([#1729](https://github.com/workos/workos-node/issues/1729)) ([77590af](https://github.com/workos/workos-node/commit/77590afc196d52a294626b7b95d0a4a4acd075e5))
* **feature-flags:** Evaluate ordered targeting rules ([#1717](https://github.com/workos/workos-node/issues/1717)) ([1b305bd](https://github.com/workos/workos-node/commit/1b305bd80ea465e73bcf30d9bce7a2b2504bb18b))
* Port DirectorySync to oagen ([#1626](https://github.com/workos/workos-node/issues/1626)) ([54ce2fa](https://github.com/workos/workos-node/commit/54ce2fa605445e07ad1abfed86ba2b74e4748352))
* **user-management:** Add verifyAccessToken ([#1733](https://github.com/workos/workos-node/issues/1733)) ([893c926](https://github.com/workos/workos-node/commit/893c92635a52155fdf1e7dc879bb0e0d21a81da6))


### Bug Fixes

* Align enum and nullable types with the API spec ([#1735](https://github.com/workos/workos-node/issues/1735)) ([c7687a4](https://github.com/workos/workos-node/commit/c7687a4a2dd8899c05f3aa30bc0a50c14ebd1560))
* **directory-sync:** Add name to DirectoryUser ([#1731](https://github.com/workos/workos-node/issues/1731)) ([5fc7c80](https://github.com/workos/workos-node/commit/5fc7c80e31e625efc8b0aff4dfc20afa748166df))
* drop before cursor on follow-up autoPagination requests ([#1720](https://github.com/workos/workos-node/issues/1720)) ([14d5e40](https://github.com/workos/workos-node/commit/14d5e40bba62176547b4d458f2d420a1a10ea89e))
* **feature-flags:** Keep polling when no error listener is attached ([#1728](https://github.com/workos/workos-node/issues/1728)) ([6b826e3](https://github.com/workos/workos-node/commit/6b826e3a8befe4a8e947d1c152731d09efe06c1c))
* Prevent throwing an error when succesfully whitelisting someone ([#1716](https://github.com/workos/workos-node/issues/1716)) ([8e4c639](https://github.com/workos/workos-node/commit/8e4c639f1fafa5217a33ec6f3bf28c3be5a438ba))
* reject malformed and future webhook timestamps ([#1723](https://github.com/workos/workos-node/issues/1723)) ([ad8bff2](https://github.com/workos/workos-node/commit/ad8bff226e9b37435f0c62390318d4819f76b3d1))
* **sso:** Make nullable Profile fields nullable instead of optional ([#1737](https://github.com/workos/workos-node/issues/1737)) ([6d4bf79](https://github.com/workos/workos-node/commit/6d4bf79fecff868f796d835fc0a212817767d1ec))
* **user-management:** Expose nested user on OrganizationMembership ([#1732](https://github.com/workos/workos-node/issues/1732)) ([b30f7ba](https://github.com/workos/workos-node/commit/b30f7bae62472ed67969d26df688c1077cd63025))
* **vault:** Remove stale duplicate object interfaces ([#1738](https://github.com/workos/workos-node/issues/1738)) ([0d3c887](https://github.com/workos/workos-node/commit/0d3c8876a1f5d63968c523b368c2750e586b482b))

## [11.0.0](https://github.com/workos/workos-node/compare/v10.14.0...v11.0.0) (2026-09-28)


### ⚠ BREAKING CHANGES

* **pipes:** Support organization-owned and multiple connections ([#1712](https://github.com/workos/workos-node/issues/1712))

### Features

* **pipes:** Support organization-owned and multiple connections ([#1712](https://github.com/workos/workos-node/issues/1712)) ([9c3e40d](https://github.com/workos/workos-node/commit/9c3e40d5ade28753a1d6fde57add708c5da7f0ee))

## [10.14.0](https://github.com/workos/workos-node/compare/v10.13.0...v10.14.0) (2026-09-21)


### Features

* Add optional issuer option for session token validation ([#1694](https://github.com/workos/workos-node/issues/1694)) ([02effa7](https://github.com/workos/workos-node/commit/02effa74892462bac8e57549124166b705118224))
* **audit-logs:** Add Audit Log Retention methods ([#1705](https://github.com/workos/workos-node/issues/1705)) ([ab1c464](https://github.com/workos/workos-node/commit/ab1c46440885374acd5761418d8d6e588cc1267d))


### Bug Fixes

* **ci:** harden dep-bump workflow against sed injection ([#1709](https://github.com/workos/workos-node/issues/1709)) ([6e1e1fe](https://github.com/workos/workos-node/commit/6e1e1fe3421a924217385b59a6f763851c6f2993))
* encode caller-supplied path parameters in legacy modules ([#1710](https://github.com/workos/workos-node/issues/1710)) ([1fe77c6](https://github.com/workos/workos-node/commit/1fe77c60b73aa8a2cfc6b11d8513078cefcf7a4a))
* keep request timeouts active while reading response bodies ([#1711](https://github.com/workos/workos-node/issues/1711)) ([26eaed6](https://github.com/workos/workos-node/commit/26eaed6bd12fae5aeea9830cfee05a130c0429a7))
* reject 5-byte LEB128 encodings that overflow uint32 in decodeUInt32 ([#1690](https://github.com/workos/workos-node/issues/1690)) ([fb303c9](https://github.com/workos/workos-node/commit/fb303c98af39ae4559e8ec7d0922fbd788238018))
* **session:** return refreshed user and impersonator from refresh() ([#1708](https://github.com/workos/workos-node/issues/1708)) ([855063b](https://github.com/workos/workos-node/commit/855063bb3311a13f946f629ea1b8d949f3c790d3))

## [10.13.0](https://github.com/workos/workos-node/compare/v10.12.0...v10.13.0) (2026-08-31)


### Features

* Add Agent Blueprints API support ([#1687](https://github.com/workos/workos-node/issues/1687)) ([364e223](https://github.com/workos/workos-node/commit/364e223f2063ce5341986091107b9bd971eadd2f))
* Add Waitlists API support ([#1689](https://github.com/workos/workos-node/issues/1689)) ([0faa84f](https://github.com/workos/workos-node/commit/0faa84f3dc1aec556a1c93c3a21eb887e7840f50))

## [10.12.0](https://github.com/workos/workos-node/compare/v10.11.0...v10.12.0) (2026-08-27)


### Features

* Add IT Contacts API ([#1681](https://github.com/workos/workos-node/issues/1681)) ([5237aa2](https://github.com/workos/workos-node/commit/5237aa256f21419fc6dceed993ae6beda0bb0da4))


### Bug Fixes

* **events:** Type Pipes connected account events ([#1686](https://github.com/workos/workos-node/issues/1686)) ([b880c76](https://github.com/workos/workos-node/commit/b880c7648f6f1867a88b5c4c793f61bad6389129))
* Surface the error field and request ID on 422 exceptions ([#1656](https://github.com/workos/workos-node/issues/1656)) ([2bc92ef](https://github.com/workos/workos-node/commit/2bc92ef69d5325562fbc2bd7ad67200a0b0eace7))

## [10.11.0](https://github.com/workos/workos-node/compare/v10.10.0...v10.11.0) (2026-08-21)


### Features

* Evaluate custom targets in the feature flags runtime client ([#1674](https://github.com/workos/workos-node/issues/1674)) ([f30c3fa](https://github.com/workos/workos-node/commit/f30c3fa4233185ac965dbaec9a13f02f7db2ecbe))

## [10.10.0](https://github.com/workos/workos-node/compare/v10.9.0...v10.10.0) (2026-08-13)


### Features

* expose authentication method on action contexts ([#1671](https://github.com/workos/workos-node/issues/1671)) ([6739820](https://github.com/workos/workos-node/commit/6739820bca718e9312f6e803cd19659cce03d631))

## [10.9.0](https://github.com/workos/workos-node/compare/v10.8.0...v10.9.0) (2026-07-30)


### Features

* Add linkClaimAttemptToExternalUser to Agents module ([#1652](https://github.com/workos/workos-node/issues/1652)) ([5e4813f](https://github.com/workos/workos-node/commit/5e4813f8f47e1d4c7d8bacd792d7e7939a9a6d64))
* Add user API key methods ([#1655](https://github.com/workos/workos-node/issues/1655)) ([17e41e0](https://github.com/workos/workos-node/commit/17e41e09d59fe8fdfd62c524418ce49c7c19f9de))
* Distinguish transient from terminal failures in CookieSession.refresh() ([#1663](https://github.com/workos/workos-node/issues/1663)) ([2c570a5](https://github.com/workos/workos-node/commit/2c570a56f12f156bee11ebbf6781e77cfb3cbb48))


### Bug Fixes

* `totp` on list-path `AuthenticationFactor` is now optional to match the API ([#1665](https://github.com/workos/workos-node/issues/1665)) ([53a506b](https://github.com/workos/workos-node/commit/53a506ba1f69452dd0ca42f8667914aab81e12d4))
* delete requests drop query params passed via `{query: ...}` ([#1668](https://github.com/workos/workos-node/issues/1668)) ([08a8a73](https://github.com/workos/workos-node/commit/08a8a7329dca7774ece76fb1dcdd274f738b772e))

## [10.8.0](https://github.com/workos/workos-node/compare/v10.7.0...v10.8.0) (2026-07-16)


### Features

* Add agent registration read and credential validation methods ([#1642](https://github.com/workos/workos-node/issues/1642)) ([d4274fc](https://github.com/workos/workos-node/commit/d4274fcb52760d2ccf6070d8b61c8717dfddb206))
* Add API-key installation support to Pipes ([#1649](https://github.com/workos/workos-node/issues/1649)) ([6e6996d](https://github.com/workos/workos-node/commit/6e6996d24309e515bd457e964f6edc63e796c884))
* Add configurable automatic retries to the HTTP client ([#1659](https://github.com/workos/workos-node/issues/1659)) ([366b0cd](https://github.com/workos/workos-node/commit/366b0cd3c7c7731d0d8a40c93c3a740d3faa0cfb))
* Generate Pipes off the OpenAPI spec ([#1625](https://github.com/workos/workos-node/issues/1625)) ([5abfdb1](https://github.com/workos/workos-node/commit/5abfdb1b7891989eec145b6cc8994cb1116bd7dd))
* **pipes:** Add Data Integration operations and models ([#1653](https://github.com/workos/workos-node/issues/1653)) ([4b76690](https://github.com/workos/workos-node/commit/4b76690bd144bdd9469af173e869dc759c173078))
* Surface agent registration id on API key validation ([#1644](https://github.com/workos/workos-node/issues/1644)) ([b03cdd0](https://github.com/workos/workos-node/commit/b03cdd0975364272c818a9c32281993f1f4a7a5b))


### Bug Fixes

* ApiKey.owner type missing user variant and organizationId ([#1650](https://github.com/workos/workos-node/issues/1650)) ([f896a1f](https://github.com/workos/workos-node/commit/f896a1f39c1abc0e8fcd04ec9eee8d9c7e706a94))

## [10.7.0](https://github.com/workos/workos-node/compare/v10.6.0...v10.7.0) (2026-06-25)


### Features

* Add source to role assignments to distinguish group grants ([#1646](https://github.com/workos/workos-node/issues/1646)) ([574f5ca](https://github.com/workos/workos-node/commit/574f5cabb4c5c13f22841d16096a6ce49796018e))

## [10.6.0](https://github.com/workos/workos-node/compare/v10.5.0...v10.6.0) (2026-06-25)


### Features

* **user-management:** add max_age parameter to getAuthorizationUrl ([#1643](https://github.com/workos/workos-node/issues/1643)) ([730404e](https://github.com/workos/workos-node/commit/730404e3c753b3250da0c777929b24e9f955ba70))

## [10.5.0](https://github.com/workos/workos-node/compare/v10.4.1...v10.5.0) (2026-06-24)


### Features

* Add signalsId to user management APIs ([#1618](https://github.com/workos/workos-node/issues/1618)) ([b6e7944](https://github.com/workos/workos-node/commit/b6e7944796945b20d4a75177c9ea0a4d34ea20d8))

## [10.4.1](https://github.com/workos/workos-node/compare/v10.4.0...v10.4.1) (2026-06-23)


### Bug Fixes

* **events:** Add resourceTypeSlug to RoleEvent deserialization ([#1638](https://github.com/workos/workos-node/issues/1638)) ([d478595](https://github.com/workos/workos-node/commit/d4785958cdaf1ee2d7857022fb4e89ff4e9518b5))

## [10.4.0](https://github.com/workos/workos-node/compare/v10.3.0...v10.4.0) (2026-06-18)


### Features

* **user-management:** Add invitationToken to getAuthorizationUrl options ([#1612](https://github.com/workos/workos-node/issues/1612)) ([a2d516f](https://github.com/workos/workos-node/commit/a2d516fef5c7cf70aaf69b165f581ffe6dad5360))

## [10.3.0](https://github.com/workos/workos-node/compare/v10.2.1...v10.3.0) (2026-06-17)


### Features

* **authorization:** Add group role assignment endpoints ([#1619](https://github.com/workos/workos-node/issues/1619)) ([df60af3](https://github.com/workos/workos-node/commit/df60af3ba4fc2ea94fd0a7acd26daef9f56c3781))

## [10.2.1](https://github.com/workos/workos-node/compare/v10.2.0...v10.2.1) (2026-06-16)


### Bug Fixes

* Prevent handleParseError from double-reading response body ([#1622](https://github.com/workos/workos-node/issues/1622)) ([e1cdb7f](https://github.com/workos/workos-node/commit/e1cdb7f45f550bc77a28737991b42b9fd2862f06))

## [10.2.0](https://github.com/workos/workos-node/compare/v10.1.0...v10.2.0) (2026-06-02)


### Features

* **authkit:** Add Radar challenge completion and error handling ([#1606](https://github.com/workos/workos-node/issues/1606)) ([420e739](https://github.com/workos/workos-node/commit/420e739ea062f5f909d0845a25c194d535d3b05d))


### Bug Fixes

* migrate Widgets API to oagen work ([#1605](https://github.com/workos/workos-node/issues/1605)) ([19c1de6](https://github.com/workos/workos-node/commit/19c1de639392ac331823986d15e1117fbe698aa0))

## [10.1.0](https://github.com/workos/workos-node/compare/v10.0.0...v10.1.0) (2026-06-02)


### Features

* Add name field to Profile, User, and Actions interfaces ([#1602](https://github.com/workos/workos-node/issues/1602)) ([df3ecbd](https://github.com/workos/workos-node/commit/df3ecbd3feadffb9dc9c25a31f5dc55a9e1a5ec2))
* **authkit:** Add Radar fields to headless AuthKit methods ([#1603](https://github.com/workos/workos-node/issues/1603)) ([4f34f01](https://github.com/workos/workos-node/commit/4f34f018feb7b66adcff63078d83eeecf67a877e))


### Bug Fixes

* **connect:** Serialize pagination options for auto-pagination ([#1601](https://github.com/workos/workos-node/issues/1601)) ([c8333f4](https://github.com/workos/workos-node/commit/c8333f41ae36e262901b3d0048e44c94a49f2d5a))

## [10.0.0](https://github.com/workos/workos-node/compare/v9.3.1...v10.0.0) (2026-05-27)


### ⚠ BREAKING CHANGES

* remove search param from listResources ([#1591](https://github.com/workos/workos-node/issues/1591))
* **groups:** `Group.createdAt` and `Group.updatedAt` now deserialize as `Date` objects
* **vault:** `listObjects` now returns an auto-paginatable object summary collection instead of the previous list digest shape
* **vault:** generated Vault response types now use SDK-shaped camelCase fields for key and object responses
* **webhooks:** `Webhooks` constructor signature changed from `constructor(cryptoProvider: CryptoProvider)` to `constructor(workos: WorkOS)` ([#1592](https://github.com/workos/workos-node/issues/1592))

### Features

* Add Radar to Node SDK ([#1596](https://github.com/workos/workos-node/issues/1596)) ([6330961](https://github.com/workos/workos-node/commit/6330961da4b1f249f86825ad3eafc8643c275318))
* **connect:** Add Connect module ([#1597](https://github.com/workos/workos-node/issues/1597)) ([4011dd0](https://github.com/workos/workos-node/commit/4011dd0b62f7d57e6f4fabb275bdfdc90a0fb7f7))
* **groups:** Regenerate Groups module via oagen ([a3c14b3](https://github.com/workos/workos-node/commit/a3c14b31cba51aafad931ee512c6832d14a4f776))
* remove search param from listResources ([#1591](https://github.com/workos/workos-node/issues/1591)) ([9ebc818](https://github.com/workos/workos-node/commit/9ebc818c908bb4ada660cd6ccefff43c36dec148))
* **vault:** Add generated Vault serializers and types, including rekey support, object list filters, and delete version checks ([a3c14b3](https://github.com/workos/workos-node/commit/a3c14b31cba51aafad931ee512c6832d14a4f776))
* **webhooks:** Add webhook endpoint CRUD ([#1592](https://github.com/workos/workos-node/issues/1592)) ([3b226d7](https://github.com/workos/workos-node/commit/3b226d71405b55f5eb519b533087902395c3e580))


### Bug Fixes

* **renovate:** explicitly enable minor and patch updates ([#1598](https://github.com/workos/workos-node/issues/1598)) ([ad48448](https://github.com/workos/workos-node/commit/ad484483f1a1ec3a6c990d778121c663970c38f1))

## [9.3.1](https://github.com/workos/workos-node/compare/v9.3.0...v9.3.1) (2026-05-19)


### Bug Fixes

* set canonical User-Agent header format ([#1576](https://github.com/workos/workos-node/issues/1576)) ([4169434](https://github.com/workos/workos-node/commit/4169434bc9b59d77c3b226292441e8bad0a0df91))
* **webhooks:** accept raw request bytes for signature verification ([#1578](https://github.com/workos/workos-node/issues/1578)) ([112b261](https://github.com/workos/workos-node/commit/112b261ecbfc68d0ee4912ad78095b1c70cf58b5))

## [9.3.0](https://github.com/workos/workos-node/compare/v9.2.0...v9.3.0) (2026-05-13)


### Features

* Add resource and role_slug filter params to list role assignments ([#1585](https://github.com/workos/workos-node/issues/1585)) ([4f32a83](https://github.com/workos/workos-node/commit/4f32a83c1b490ffe97ecdfb18dadee22061d93c8))

## [9.2.0](https://github.com/workos/workos-node/compare/v9.1.1...v9.2.0) (2026-05-04)


### Features

* Add resource role assignments methods ([#1580](https://github.com/workos/workos-node/issues/1580)) ([ec8dd0f](https://github.com/workos/workos-node/commit/ec8dd0f66e507f4fb9dfe3d13260eb5da7c8ba77))

## [9.1.1](https://github.com/workos/workos-node/compare/v9.1.0...v9.1.1) (2026-04-24)


### Bug Fixes

* Correctly handle all `isAuthenticationErrorData` cases ([#1573](https://github.com/workos/workos-node/issues/1573)) ([b572431](https://github.com/workos/workos-node/commit/b572431a9e225a8eb524220b054cef0596c7574b))
* Fix incorrect url for listEffectivePermissionsByExternalId ([#1574](https://github.com/workos/workos-node/issues/1574)) ([8f8fc81](https://github.com/workos/workos-node/commit/8f8fc8168f6fcf6109e99938ab36c588c3e9bf62))
* restore typed data on `AuthenticationErrorData` ([#1570](https://github.com/workos/workos-node/issues/1570)) ([a7a1e6d](https://github.com/workos/workos-node/commit/a7a1e6dee05d9449b4c565906536f67b343d0fd1))
* revert "Rename Authorization methods to match oagen hints" ([7ab0380](https://github.com/workos/workos-node/commit/7ab03806854349928bac91d3f014e37f33cf94cc))

## [9.1.0](https://github.com/workos/workos-node/compare/v9.0.0...v9.1.0) (2026-04-21)


### Features

* add support for role_slug in invitation schema ([#1567](https://github.com/workos/workos-node/issues/1567)) ([ba29409](https://github.com/workos/workos-node/commit/ba29409743619ebb855c06b7c9987114afae61ea))

## [9.0.0](https://github.com/workos/workos-node/compare/v8.13.0...v9.0.0) (2026-04-21)


### ⚠ BREAKING CHANGES

* rename `portal` to `adminPortal` ([#1562](https://github.com/workos/workos-node/issues/1562))
* standardize authorization list endpoint pagination ([#1553](https://github.com/workos/workos-node/issues/1553))
* Drop Node.js v20 support, require v22.11+ ([#1560](https://github.com/workos/workos-node/issues/1560))
* Remove legacy FGA package ([#1559](https://github.com/workos/workos-node/issues/1559))

### Features

* Add groups endpoints and group event types ([#1564](https://github.com/workos/workos-node/issues/1564)) ([cb0c46d](https://github.com/workos/workos-node/commit/cb0c46d74304942146259c4b90778f05fc16df64))
* adding three new conection types to node SDK connection type enums ([#1389](https://github.com/workos/workos-node/issues/1389)) ([c11cfd6](https://github.com/workos/workos-node/commit/c11cfd659f2a151b3e03e7db88feac1fac3a6483))
* standardize authorization list endpoint pagination ([#1553](https://github.com/workos/workos-node/issues/1553)) ([7a91d74](https://github.com/workos/workos-node/commit/7a91d74146c0b4464aefa0e046c7fc002464a8ee))
* Update Node SDK to include auditlogs.listSchemas ([#1457](https://github.com/workos/workos-node/issues/1457)) ([c31736d](https://github.com/workos/workos-node/commit/c31736df36c5c933628950e5be38ae542883116c))


### Bug Fixes

* add JSDoc docstrings from OpenAPI spec to all resource methods ([#1565](https://github.com/workos/workos-node/issues/1565)) ([562a57a](https://github.com/workos/workos-node/commit/562a57abfbabbb37c037fee53544c47df662cd57))
* **errors:** type server/auth errors and restore type compatibility ([#1561](https://github.com/workos/workos-node/issues/1561)) ([e149152](https://github.com/workos/workos-node/commit/e149152e873afd3ef9034c27a4505281bbadca9e))
* Export `ConflictException` and add `code` ([#1563](https://github.com/workos/workos-node/issues/1563)) ([a5524f8](https://github.com/workos/workos-node/commit/a5524f8d567ea842297ef780d9fd11f3120ad7ce))
* Normalize GithubOAuth to GitHubOAuth in identity deserialization ([#1566](https://github.com/workos/workos-node/issues/1566)) ([61f54a5](https://github.com/workos/workos-node/commit/61f54a544434d7af8ca2e93d742214c6fa776c6e))
* Remove extractVersion from matchUpdateTypes rules ([#1557](https://github.com/workos/workos-node/issues/1557)) ([f6272ea](https://github.com/workos/workos-node/commit/f6272ea85ecf4fa72142a8a046a8df175c180f0a))
* rename `portal` to `adminPortal` ([#1562](https://github.com/workos/workos-node/issues/1562)) ([80614d4](https://github.com/workos/workos-node/commit/80614d470ea43d11f76824db4390726fba041002))


### Code Refactoring

* Drop Node.js v20 support, require v22.11+ ([#1560](https://github.com/workos/workos-node/issues/1560)) ([24609a7](https://github.com/workos/workos-node/commit/24609a737cb26d159774dd89ffca384cbc6c6723))
* Remove legacy FGA package ([#1559](https://github.com/workos/workos-node/issues/1559)) ([8cdd668](https://github.com/workos/workos-node/commit/8cdd668949d0b04e3b3eaf3214153d58ca16b0b1))

Read the [V9_MIGRATION_GUIDE.md](https://github.com/workos/workos-node/blob/main/docs/V9_MIGRATION_GUIDE.md) for more information.

## [8.13.0](https://github.com/workos/workos-node/compare/v8.12.1...v8.13.0) (2026-04-13)


### Features

* Add resource_type_slug to createOrganizationRole to create resource-scoped custom roles ([#1549](https://github.com/workos/workos-node/issues/1549)) ([36fb14a](https://github.com/workos/workos-node/commit/36fb14a81884892ba325a9d8a3f2b8e1c9023b58))

## [8.12.1](https://github.com/workos/workos-node/compare/v8.12.0...v8.12.1) (2026-04-07)


### Bug Fixes

* **events:** handle domain verification failed ([#1543](https://github.com/workos/workos-node/issues/1543)) ([0f3f1ce](https://github.com/workos/workos-node/commit/0f3f1ceef4a6da35ce3caf434835f0ec0ae2b827))

## [8.12.0](https://github.com/workos/workos-node/compare/v8.11.1...v8.12.0) (2026-04-06)


### Features

* Add vault.byok_key.verification_completed event interface ([#1544](https://github.com/workos/workos-node/issues/1544)) ([5b29d3c](https://github.com/workos/workos-node/commit/5b29d3c0c961ca79b4dde30f8d95821847942c65))

## [8.11.1](https://github.com/workos/workos-node/compare/v8.11.0...v8.11.1) (2026-04-04)


### Bug Fixes

* replace node:events with eventemitter3 in runtime client ([#1540](https://github.com/workos/workos-node/issues/1540)) ([e293be1](https://github.com/workos/workos-node/commit/e293be1328cecbdee6107d86252341de0f387692))

## [8.11.0](https://github.com/workos/workos-node/compare/v8.10.0...v8.11.0) (2026-04-02)


### Features

* Adds feature flags runtime client with local evaluation ([#1511](https://github.com/workos/workos-node/issues/1511)) ([581c618](https://github.com/workos/workos-node/commit/581c6182bc18384ba9912f681d76acb19d5964a2))


### Bug Fixes

* **security:** resolve miniflare and undici vulnerabilities ([#1500](https://github.com/workos/workos-node/issues/1500)) ([cd6ddd0](https://github.com/workos/workos-node/commit/cd6ddd017090786cc7b17b1398b1049201121fce))

## [8.10.0](https://github.com/workos/workos-node/compare/v8.9.0...v8.10.0) (2026-03-25)


### Features

* add vault events ([#1531](https://github.com/workos/workos-node/issues/1531)) ([a5e619f](https://github.com/workos/workos-node/commit/a5e619f7aa31b5c93054bd5a0eeba37d1f052f52))


### Bug Fixes

* correct typecheck issues ([#1526](https://github.com/workos/workos-node/issues/1526)) ([5e52f6c](https://github.com/workos/workos-node/commit/5e52f6c72b503873f92b57b941e6b587d6e1c872))
* CreateAuthorizationResourceOptions type definition ([#1530](https://github.com/workos/workos-node/issues/1530)) ([be2ec40](https://github.com/workos/workos-node/commit/be2ec40abbc57a170b6b20f48d8e01e1258ec8f0))
* **events:** add missing order parameter to listEvents ([#1524](https://github.com/workos/workos-node/issues/1524)) ([2f3dcb4](https://github.com/workos/workos-node/commit/2f3dcb4688bae519d114cc573cd5bf8da1bd0fd6))
* **vault:** forward order and before params in listObjects ([#1527](https://github.com/workos/workos-node/issues/1527)) ([2f9c2f1](https://github.com/workos/workos-node/commit/2f9c2f19c2a31150745c47b504b83d86593a087b))

## [8.9.0](https://github.com/workos/workos-node/compare/v8.8.0...v8.9.0) (2026-03-12)


### Features

* **user-management:** add claimNonce to getAuthorizationUrl ([#1518](https://github.com/workos/workos-node/issues/1518)) ([19e4a20](https://github.com/workos/workos-node/commit/19e4a20e7db39a1fb5546229596cfaaa851907c2))
* **user-management:** add directoryManaged to OrganizationMembership ([#1512](https://github.com/workos/workos-node/issues/1512)) ([4594f4e](https://github.com/workos/workos-node/commit/4594f4e2a871e94d719312bf0500f4d106169ed7))


### Bug Fixes

* Bump minimatch from 3.1.2 to 3.1.5 ([#1507](https://github.com/workos/workos-node/issues/1507)) ([fe74c33](https://github.com/workos/workos-node/commit/fe74c3342a0cbd61d265c1ddd5dd02a5a21eb371))
* preserve sso context in authentication event deserialisation ([#1487](https://github.com/workos/workos-node/issues/1487)) ([2bad11c](https://github.com/workos/workos-node/commit/2bad11ca72127677fddfd2ae490a98cb77c53655))
* preserve verification_prefix in organization domain deserialization ([#1486](https://github.com/workos/workos-node/issues/1486)) ([640f0e4](https://github.com/workos/workos-node/commit/640f0e419712755ce0e1f68dd3f441ce1282a75a))

## [8.8.0](https://github.com/workos/workos-node/compare/v8.7.0...v8.8.0) (2026-03-03)


### Features

* add missing auth methods ([#1509](https://github.com/workos/workos-node/issues/1509)) ([3a5ce41](https://github.com/workos/workos-node/commit/3a5ce41949d09de38a6aa9c919617267c83714a0))


### Bug Fixes

* export CookieSession from package root ([#1504](https://github.com/workos/workos-node/issues/1504)) ([29048e9](https://github.com/workos/workos-node/commit/29048e992a08f32d353b38f2c53346ca3f39a16e))

## [8.7.0](https://github.com/workos/workos-node/compare/v8.6.0...v8.7.0) (2026-02-26)


### Features

* add `resourceTypeSlug` to permissions, environment and organization roles ([#1502](https://github.com/workos/workos-node/issues/1502)) ([74dadc6](https://github.com/workos/workos-node/commit/74dadc6310412e4f3601d1ba90d3fc2d8fabde0a))
* Add deserialisation support for feature flag events ([#1494](https://github.com/workos/workos-node/issues/1494)) ([3621424](https://github.com/workos/workos-node/commit/36214248128c1414bebceda634dc39689c296368))


### Bug Fixes

* update release-please manifest to match actual version 8.6.0 ([#1503](https://github.com/workos/workos-node/issues/1503)) ([6814a5c](https://github.com/workos/workos-node/commit/6814a5c75c12bbe02ed7db32ca8eb84c080b5d98))
