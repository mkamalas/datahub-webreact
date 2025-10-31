import React from 'react';

import { useParams } from 'react-router';
import { Divider, Table, Typography } from 'antd';
import { grey } from '@ant-design/colors';
import styled from 'styled-components';

import { Message } from '../../shared/Message';
import { decodeUrn } from '../shared/utils';
import { Role } from '../../../types.generated';

type RolePageParams = {
    urn: string;
};

const ColumnTitle = styled(Typography.Text)`
    &&& {
        font-weight: 700;
        font-size: 15px;
    } 
`;

const TitleLabel = styled(Typography.Text)`
    &&& {
        font-weight: 500;
        font-size: 14px;
    } 
`;

const DescriptionLabel = styled(Typography.Text)`
    &&& {
        font-size: 14px;
        font-weight: 400;
    }
`;

export const RoleEntityTableColumn = (): JSX.Element => {
    return (
        <div style={{
            width: "100%",
            backgroundColor: "#f0f2f5",
            display: "flex",
            padding: "10px"
        }}>
            <div style={{ width: "2.5%" }} />
            <div style={{ width: "30%" }} >
                <ColumnTitle>
                    Secure Roles
                </ColumnTitle>
            </div>
            <div style={{ width: "67.5%%" }}>
                <ColumnTitle>
                    Description
                </ColumnTitle>
            </div>
        </div>
    );
}

const RoleEntityTableRow = ({ data }: RoleEntityPreviewProps) => {
    return (
        <div style={{ width: "100%", display: "flex", alignItems: "center" }}>
            <div style={{ width: "31.5%", paddingRight: "5px" }}>
                <TitleLabel>
                    {data?.properties?.name}
                </TitleLabel>
            </div>
            <div style={{ width: "68%" }}>
                <DescriptionLabel>
                    {data?.properties?.description}
                </DescriptionLabel>
            </div>
        </div>
    );
};


type RoleEntityPreviewProps = {
    data: Role;
};


export const RoleEntityPreview = ({ data }: RoleEntityPreviewProps): JSX.Element => {
    const { urn: encodedUrn } = useParams<RolePageParams>();
    const urn = decodeUrn(encodedUrn);
    return <RoleEntityTableRow data={data} />
}
