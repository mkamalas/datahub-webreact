import React, { useState, useMemo } from 'react';
import { DownOutlined, RightOutlined } from '@ant-design/icons';
import { Button, Spin } from 'antd';
import './ProductSummaryTab.less';
import SubscriptionSummary from "./SubscriptionSummary";
import BundledTaskGroupSummary from "./BundledTaskGroupSummary"
import { DfSubscriptionBundle, TaskGroupType, TaskGroupDecision } from '@src/types.generated';
import { useEntityData } from '@src/app/entity/shared/EntityContext';
import moment from 'moment';

const BundledSubscriptionSubscriptionSummary = ({ properties }: { properties?: any }): JSX.Element => {

    const { entityData, loading } = useEntityData();
    const taskGroupUrn = properties?.taskGroupUrn;

    const bundleData = entityData as DfSubscriptionBundle;
    const roleList = bundleData?.approvalProperties?.ApproverRole?.split(',') || [];
    roleList.push(...(bundleData?.info?.associatedSubscriptions?.flatMap((sub) => 
        sub?.approvalProperties?.ApproverRole?.split(',') || []) || []));
    
    const isTier1 = roleList?.some((role) => role?.includes('Tier')) || false;

    const taskGroupInfo = useMemo(() => {
        return bundleData?.taskGroups?.relationships?.find((tg) => tg?.entity?.urn === taskGroupUrn)?.entity?.info;
    }, [bundleData, taskGroupUrn]);

    const filteredTaskGroups = useMemo(() => {
        return bundleData?.taskGroups?.relationships
            ?.filter((tg) => (tg?.entity?.info?.decision === TaskGroupDecision.Approved || tg?.entity?.info?.decision === TaskGroupDecision.AutoApproved) &&
                              tg?.entity?.info?.taskGroupType !== TaskGroupType.SubscriptionBundleRequest &&
                              tg?.entity?.info?.taskGroupType !== TaskGroupType.SubscriptionRequest &&
                              tg?.entity?.urn !== taskGroupUrn &&
                              moment(tg?.entity?.info?.created?.time).isBefore(moment(taskGroupInfo?.created?.time)))
            ?.sort((a, b) => moment(b?.entity?.info?.created?.time).diff(moment(a?.entity?.info?.created?.time)));
    }, [bundleData, taskGroupInfo, taskGroupUrn]);


    const SubscriptionContent = React.memo((): JSX.Element => {
        return (
            <>
                <BundledTaskGroupSummary properties={{ ...properties }} />
                {!loading && filteredTaskGroups.length > 0 && <TogglePreviousButton filteredTaskGroups={filteredTaskGroups} properties={properties} />}
                <SubscriptionSummary 
                    properties={{
                        ...properties,
                        data: bundleData,
                        isTier1,
                        loading,
                        showHeader: taskGroupInfo?.taskGroupType !== TaskGroupType.SubscriptionBundleRequest,
                    }}
                />
            </>
        );
    });
    return (
        <>
            <Spin spinning={loading}>
                <SubscriptionContent />
            </Spin>
        </>
    );
};

export default BundledSubscriptionSubscriptionSummary;

const TogglePreviousButton: React.FC<{
    filteredTaskGroups: Array<{
        entity: {
            urn: string;
            info: {
                created: { time: string };
            };
        };
    }>;
    properties: any;
}> = ({ filteredTaskGroups, properties }) => {
    const [showPreviousState, setShowPreviousState] = useState(false);

    const togglePrevious = () => {
        setShowPreviousState((prev) => !prev);
    };

    return (
        <>
            <Button className="show-changes-btn" onClick={togglePrevious}>
                {!showPreviousState ? (
                    <>
                        Show Previous Changes <RightOutlined />
                    </>
                ) : (
                    <>
                        Hide Previous Changes <DownOutlined />
                    </>
                )}
            </Button>
            {showPreviousState &&
                filteredTaskGroups
                    ?.sort((a, b) => {
                        return moment(b.entity.info.created.time).diff(moment(a.entity.info.created.time));
                    })
                    ?.map((tg) => (
                        <div className="previous-taskgroup-division" key={tg.entity.urn}>
                            <BundledTaskGroupSummary properties={{ ...properties, taskGroupUrn: tg.entity.urn }} />
                        </div>
                    ))}
        </>
    );
};

