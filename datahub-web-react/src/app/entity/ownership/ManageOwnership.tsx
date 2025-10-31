import { Typography } from 'antd';
import React from 'react';
import styled from 'styled-components/macro';

import { OwnershipList } from '@app/entity/ownership/OwnershipList';

const PageContainer = styled.div`
    padding-top: 20px;
    width: 100%;
    display: flex;
    flex-direction: column;
    overflow: auto;
`;

const PageHeaderContainer = styled.div`
    && {
        padding-left: 24px;
    }
`;

const PageTitle = styled(Typography.Title)`
    && {
        margin-bottom: 12px;
    }
    color: #000;
    font-family: "Graphik UHG" !important;
    font-style: normal;
    font-weight: 600;
    font-size: 24px;
    line-height: 32px;
`;

const ListContainer = styled.div`
    display: flex;
    flex-direction: column;
    overflow: auto;
`;

/**
 * Component used for displaying the 'Manage Ownership' experience.
 */
export const ManageOwnership = () => {
    return (
        <PageContainer>
            <PageHeaderContainer>
                <PageTitle level={3}>Manage Ownership</PageTitle>
                <Typography.Paragraph type="secondary" style={{ color: "#595959", fontFamily: "Graphik UHG" }}>
                    Create, edit, and remove custom Ownership Types.
                </Typography.Paragraph>
            </PageHeaderContainer>
            <ListContainer>
                <OwnershipList />
            </ListContainer>
        </PageContainer>
    );
};
