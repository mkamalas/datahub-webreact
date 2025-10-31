import React, { useEffect, useState } from 'react';
import { Spin, Typography, TableColumnsType, Divider, Tag } from 'antd';
import './ProductSummaryTab.less';
import SubscriptionSummary from "./SubscriptionSummary";
import { DfSubscriptionBundle, TaskGroupDecision } from '@src/types.generated';
import { useEntityData } from '@src/app/entity/shared/EntityContext';
import { StyledLink } from '@src/app/shared/styleUtils';
import moment from 'moment';
import BundledTaskGroupSummary from "./BundledTaskGroupSummary";

const BundledProfileSubscriptionSummary = ({ properties }: { properties?: any }): JSX.Element => {

    const { entityData, loading } = useEntityData();
    
    const bundleData = entityData as DfSubscriptionBundle;
    const roleList = bundleData?.approvalProperties?.ApproverRole?.split(',') || [];
    roleList.push(...(bundleData?.info?.associatedSubscriptions?.flatMap((sub) => 
        sub?.approvalProperties?.ApproverRole?.split(',') || []) || []));
    
    const isTier1 = roleList?.some((role) => role?.includes('Tier')) || false;

    const sortedTaskGroups = entityData?.taskGroups?.relationships
    ?.filter((tg) => (tg?.entity?.info?.decision === TaskGroupDecision.Approved || tg?.entity?.info?.decision === TaskGroupDecision.AutoApproved) &&
                      tg?.entity?.info?.taskGroupType !== 'SUBSCRIPTION_BUNDLE_REQUEST')
    ?.sort((a, b) => {
        return moment(b?.entity?.info?.created?.time).diff(moment(a?.entity?.info?.created?.time));
    });

    const SubscriptionProfileContent = React.memo((): JSX.Element => {
        return (
            <>
                {sortedTaskGroups.map((tg) => 
                    <BundledTaskGroupSummary properties={{ ...properties, taskGroupUrn: tg?.entity?.urn }} />
                )}
                <SubscriptionSummary 
                    properties={{
                        ...properties,
                        data: bundleData,
                        isTier1,
                        loading,
                        showHeader: sortedTaskGroups.length > 0,
                    }}
                />
            </>
        );
    });
    return (
        <>
            <Spin spinning={loading}>
                <SubscriptionProfileContent />
            </Spin>
        </>
    );
};

export default BundledProfileSubscriptionSummary;

