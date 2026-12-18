/**
 * Mock 数据 — 对齐 technical-contract.md 第 1 节示例
 * 用于开发态组件渲染验证与 Tab 渲染验证。
 */
export const mockOpportunities = {
    items: [
        {
            customerName: '客户A',
            projectName: '项目X',
            budgetRange: '100-200万',
            salesContact: '张飞',
            fdeContact: '李四',
            hqFdeOwner: '王五',
            status: '方案设计',
            agentHighlights: '智能客服Agent,数据分析Agent',
            riskContent: '预算审批延迟',
        },
        {
            customerName: '客户B',
            projectName: '项目Y',
            budgetRange: '200-500万',
            salesContact: '李志强',
            fdeContact: '赵六',
            hqFdeOwner: '王五',
            status: '商务谈判',
            agentHighlights: '数据分析Agent',
            riskContent: '',
        },
        {
            customerName: '客户C',
            projectName: '项目Z',
            budgetRange: '50-100万',
            salesContact: '齐欢欢',
            fdeContact: '李四',
            hqFdeOwner: '孙七',
            status: '方案设计',
            agentHighlights: '智能客服Agent,知识库Agent',
            riskContent: '客户需求变更频繁',
        },
        {
            customerName: '客户D',
            projectName: '项目W',
            budgetRange: '500-1000万',
            salesContact: '张飞',
            fdeContact: '赵六',
            hqFdeOwner: '孙七',
            status: '合同签订',
            agentHighlights: '知识库Agent,流程审批Agent',
            riskContent: '',
        },
        {
            customerName: null,
            projectName: '项目文件夹A',
            budgetRange: null,
            salesContact: null,
            fdeContact: null,
            hqFdeOwner: null,
            status: null,
            agentHighlights: null,
            riskContent: '',
        },
    ],
};
export const mockStatusStats = {
    distributions: [
        {
            status: '方案设计',
            count: 2,
            projects: [
                { customerName: '客户A', projectName: '项目X' },
                { customerName: '客户C', projectName: '项目Z' },
            ],
        },
        {
            status: '商务谈判',
            count: 1,
            projects: [
                { customerName: '客户B', projectName: '项目Y' },
            ],
        },
        {
            status: '合同签订',
            count: 1,
            projects: [
                { customerName: '客户D', projectName: '项目W' },
            ],
        },
    ],
};
export const mockAgentStats = {
    agents: [
        { agentName: '智能客服', count: 2 },
        { agentName: '数据分析', count: 2 },
        { agentName: '知识库', count: 2 },
        { agentName: '流程审批', count: 1 },
    ],
};
//# sourceMappingURL=index.js.map