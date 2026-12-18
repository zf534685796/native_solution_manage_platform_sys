import { jsx as _jsx } from "react/jsx-runtime";
/**
 * 风险事项可编辑单元格 — 基于 Ant Design Typography.Paragraph editable。
 *
 * - 限制 200 字符（规则3 / 契约 1.2）
 * - 编辑后调用 saveRisk 提交 PUT /api/opportunities/risk
 * - 保存失败时保持编辑内容不丢失，显示错误提示
 */
import { useRef, useState } from 'react';
import { Typography, message, Tooltip } from 'antd';
import { saveRisk } from '../api';
import { ApiError } from '../api/client';
import { RISK_CONTENT_MAX_LENGTH } from '../types';
const { Paragraph } = Typography;
export function RiskEditableCell({ customerName, projectName, riskContent, onSaved, }) {
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [value, setValue] = useState(riskContent);
    // 使用 ref 保存最新值，避免 onEnd 闭包捕获过期 state
    const valueRef = useRef(riskContent);
    const handleChange = (val) => {
        // 前端预校验：截断至 200 字符
        const truncated = val.length > RISK_CONTENT_MAX_LENGTH
            ? val.slice(0, RISK_CONTENT_MAX_LENGTH)
            : val;
        valueRef.current = truncated;
        setValue(truncated);
    };
    const handleStart = () => {
        setEditing(true);
    };
    const handleEnd = async () => {
        setEditing(false);
        const content = valueRef.current;
        // 内容未变化时跳过保存
        if (content === riskContent)
            return;
        setSaving(true);
        try {
            const resp = await saveRisk({
                customerName,
                projectName,
                riskContent: content,
            });
            message.success('风险事项已保存');
            onSaved?.(resp.riskContent);
        }
        catch (err) {
            if (err instanceof ApiError) {
                if (err.code === 'RISK_CONTENT_TOO_LONG') {
                    message.error('风险事项不超过200个字符');
                }
                else if (err.code === 'MISSING_REQUIRED_FIELD') {
                    message.error('客户名称或项目名称不能为空');
                }
                else {
                    message.error('保存失败，请重试');
                }
            }
            else {
                message.error('保存失败，请重试');
            }
            // 保存失败：恢复原值
            valueRef.current = riskContent;
            setValue(riskContent);
        }
        finally {
            setSaving(false);
        }
    };
    return (_jsx(Tooltip, { title: editing
            ? `最多 ${RISK_CONTENT_MAX_LENGTH} 字符（当前 ${value.length}）`
            : '点击编辑风险事项', children: _jsx(Paragraph, { editable: {
                onChange: handleChange,
                onStart: handleStart,
                onEnd: handleEnd,
                maxLength: RISK_CONTENT_MAX_LENGTH,
                tooltip: false,
                triggerType: ['text'],
            }, style: {
                marginBottom: 0,
                cursor: saving ? 'wait' : 'pointer',
                opacity: saving ? 0.6 : 1,
            }, children: value || '—' }) }));
}
//# sourceMappingURL=RiskEditableCell.js.map