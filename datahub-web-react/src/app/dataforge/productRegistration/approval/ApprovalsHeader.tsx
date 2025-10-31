import { AuditOutlined } from '@ant-design/icons';
import { Typography } from 'antd';
import React, { useEffect, useState } from 'react';
import styled from 'styled-components/macro';
import { ApprovalStatus, DataAsset, DataAssetStatus } from '../../../../types.generated';
import { NewStyledButton } from '../../../shared/styleUtils';
import DataAssetApproveModal from './dataAsset/modals/DataAssetApproveModal';
import DataAssetDenyModal from './dataAsset/modals/DataAssetDenyModal';

const EntityTitle = styled(Typography.Title)`
    margin-right: 10px;
    width: 70%;
    color: #000000d9 !important;
    font-weight: 500 !important;
    &&& {
        margin-bottom: 0;
        word-break: break-all;
    }
    .ant-typography-edit {
        font-size: 16px;
        margin-left: 10px;
    }
`;

const Container = styled.div`
    display: flex;
    width: 100%;
    justify-content: space-between;
    align-items: center;
`;

const RowCard = styled.div`
    display: flex;
    align-items: center;
    font-size: 13px;
    gap: 8px;
`;

const Header = styled.div`
    display: flex;
    flex-direction: column;
    width: 100%;
`;

const DecisionButtonsContainer = styled.div`
    display: flex;
    gap: 15px;
`;

const ApprovalsHeader = ({ entity }: { entity: any }) => {
    const [isApprovalModalVisible, setIsApprovalModalVisible] = useState<boolean>(false);
    const [isDenyModalVisible, setIsDenyModalVisible] = useState<boolean>(false);

    const [isCDOApprover, setIsCDOApprover] = useState(false);

    const dataAsset = entity as DataAsset;

    useEffect(() => {
        if (dataAsset && dataAsset?.approvalProperties?.ApproverRole?.includes('CDO Approvers')) {
            setIsCDOApprover(true);
        }
    }, [dataAsset]);

    const assetName = dataAsset?.properties?.name || '';
    const assetStatus = dataAsset?.properties?.dataAssetStatus;
    const approvalStatus = dataAsset?.approvalProperties?.ApprovalStatus;

    const hideDecisionConditions = (condition: 'Approve' | 'Deny') => {
        let hide = true;
        switch (condition) {
            case 'Approve':
                hide = assetStatus !== DataAssetStatus.PendingApproval || approvalStatus !== ApprovalStatus.Required;
                break;
            case 'Deny':
                hide = assetStatus !== DataAssetStatus.PendingApproval || approvalStatus !== ApprovalStatus.Required;
                break;
        }
        return hide;
    };

    return (
        <Container>
            <Header>
                <RowCard>
                    <AuditOutlined /> Data Asset Registration Approval
                </RowCard>
                <EntityTitle level={3}>{assetName}</EntityTitle>
            </Header>
            {isCDOApprover && (
                <DecisionButtonsContainer>
                    <NewStyledButton
                        isPrimary
                        baseColor="#0066f5"
                        onClick={() => setIsApprovalModalVisible(true)}
                        hidden={hideDecisionConditions('Approve')}
                        id='data-asset-approval-approve'
                    >
                        Approve
                    </NewStyledButton>
                    <NewStyledButton
                        isPrimary={false}
                        baseColor="#cf1322"
                        onClick={() => setIsDenyModalVisible(true)}
                        hidden={hideDecisionConditions('Deny')}
                        id='data-asset-approval-deny'
                    >
                        Deny
                    </NewStyledButton>
                </DecisionButtonsContainer>
            )}
            {/* This condition for rendering the modal when isApprovalModalVisible === true is required
                for rendering the modal everytime, for pending change request computation */}
            {isApprovalModalVisible && (
                <DataAssetApproveModal
                    isApprovalModalVisible={isApprovalModalVisible}
                    setIsApprovalModalVisible={setIsApprovalModalVisible}
                />
            )}
            {isDenyModalVisible && (
                <DataAssetDenyModal
                    isDenyModalVisible={isDenyModalVisible}
                    setIsDenyModalVisible={setIsDenyModalVisible}
                />
            )}
        </Container>
    );
};

export default ApprovalsHeader;
