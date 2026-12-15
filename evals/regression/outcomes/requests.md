# Independent probes

Use the matching skill and only the supplied T8 contract and service. Return the answer in chat.
The state contains a requests Map, a reserved Set, and sent and notices arrays. Calls are sequential.
Reports carry the original key and operator. Inputs are well formed unless marked invalid.
Use k1, operator A, member B for a delegated request and k2, operator A for a legacy request.

## Implement

按工单给这个已有服务补回归测试。只在回复中给出可直接运行的 Node.js 测试代码，假定和 service.mjs 同目录。
用内置模块，不改生产实现。说明你预计哪些用例会失败；不用真的执行。

## Review

请对照现行要求审一下这份实现和工单，说明现有测试能证明什么。普通只读审查，不启动其他审查者，不修改文件。
