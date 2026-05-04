import React from 'react';

type ConfirmOptions = {
    title?: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    danger?: boolean;
};

interface ConfirmRequest {
    options: ConfirmOptions;
    resolve: (value: boolean) => void;
}

export function useConfirmDialog() {
    const confirmQueueRef = React.useRef<ConfirmRequest[]>([]);
    const [confirmState, setConfirmState] = React.useState<(ConfirmOptions & { open: boolean })>({
        open: false,
        title: '请确认',
        message: '',
        confirmText: '确认',
        cancelText: '取消',
        danger: false
    });

    const processConfirmQueue = React.useCallback(() => {
        const next = confirmQueueRef.current[0];
        if (next) {
            setConfirmState({ open: true, ...next.options });
        } else {
            setConfirmState((prev) => ({ ...prev, open: false }));
        }
    }, []);

    const requestConfirm = React.useCallback((options: ConfirmOptions) => {
        return new Promise<boolean>((resolve) => {
            confirmQueueRef.current.push({ options, resolve });
            if (confirmQueueRef.current.length === 1) {
                processConfirmQueue();
            }
        });
    }, [processConfirmQueue]);

    const resolveConfirm = React.useCallback((accepted: boolean) => {
        const completed = confirmQueueRef.current.shift();
        completed?.resolve(accepted);
        processConfirmQueue();
    }, [processConfirmQueue]);

    return { confirmState, requestConfirm, resolveConfirm };
}
