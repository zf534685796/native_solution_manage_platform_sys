import { jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { Spin, Result, Button, Empty } from 'antd';
export function StateContainer({ loading, error, empty = false, emptyText = '暂无数据', onRetry, children, }) {
    if (loading) {
        return (_jsx("div", { style: { textAlign: 'center', padding: '60px 0' }, children: _jsx(Spin, { tip: "\u52A0\u8F7D\u4E2D..." }) }));
    }
    if (error) {
        return (_jsx(Result, { status: "warning", title: "\u6570\u636E\u52A0\u8F7D\u5931\u8D25", subTitle: error.message, extra: onRetry && (_jsx(Button, { type: "primary", onClick: onRetry, children: "\u91CD\u8BD5" })) }));
    }
    if (empty) {
        return (_jsx(Empty, { description: emptyText, style: { padding: '60px 0' } }));
    }
    return _jsx(_Fragment, { children: children });
}
//# sourceMappingURL=StateContainer.js.map