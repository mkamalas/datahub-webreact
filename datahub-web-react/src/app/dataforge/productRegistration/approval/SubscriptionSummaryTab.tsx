import React, { useContext } from 'react';
import { Spin, Result } from 'antd';
import './ProductSummaryTab.less';
import DataUsageRightsContext from '../../dataUsageRights/DataUsageRightsContext';
import SubscriptionSummary from "./SubscriptionSummary";

export const SubscriptionSummaryTab = (): JSX.Element => {
    const { raw: durData, approvalProperties, loading, error } = useContext(DataUsageRightsContext);

    const role = approvalProperties?.ApproverRole;
    const dataAdminFlag = role?.includes('Data Admin') || false;
    const isTier1 = role?.includes('Tier') || false;

    const properties = {
        profilePage: false,
    }

    const SubscriptionContent = React.memo((): JSX.Element => {
        return (
            <SubscriptionSummary properties={{ ...properties, profilePage: false, isTier1 }} />
        );
    });
    return (
        <>
            {error && <Result status="warning" title="There was an error retrieving the subscription." />}
            {!error && !loading && (
                <Spin spinning={loading}>
                    <SubscriptionContent />
                </Spin>
            )}
        </>
    );
};
