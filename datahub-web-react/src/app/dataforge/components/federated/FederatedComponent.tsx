import React, { lazy, useMemo, memo, Suspense } from 'react';
import { useRecoilValue } from 'recoil';
import { shareScope } from '../atoms/sharing';

type Props = {
    scope: string;
    module: any;
    fallback: any;
    user?: any;
    variant?: string;
    env?: string;
};

function FederatedComponent({ scope = 'oeFed', module, fallback = null, ...props }: Props) {
    const sharedModules = useRecoilValue(shareScope);
    const Component = useMemo(() => {
        global[scope].init(sharedModules);
        return lazy(() =>
            global[scope].get(module).then((factory) => ({
                __esModule: true,
                ...factory(),
            })),
        );
    }, [scope, module]);
    return (
        <Suspense fallback={fallback}>
            <Component {...props} />
        </Suspense>
    );
}

export default memo(FederatedComponent);
