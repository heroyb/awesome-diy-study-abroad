# 参与贡献

欢迎帮忙补充院校、纠正数据或改进清单。

## 最简单的方式

- [求补充院校 / 专业](../../issues/new?template=school-request.yml)
- [报告数据错误](../../issues/new?template=data-correction.yml)

## 提交 Pull Request

1. 只修改 `data/` 下的文件（`README.md` 与 `site/` 由脚本生成）。
2. 每条修改附上学校或官方机构的出处链接。
3. 本地运行：
   ```bash
   node scripts/build.mjs
   node scripts/check-compliance.mjs
   ```
4. 文案请保持客观：只描述官方公布的门槛与费用，不做录取结果承诺或主观预测。

## 不接受的内容

- 中介、付费咨询、代写代申请推广
- 无官方出处的数据
- 任何个人联系方式
