import React from 'react';
import styled from "styled-components";
import {Typography} from "antd";
import RenderStarRate from '@app/entity/shared/tabs/MeshCertScore/components/RenderStarRate';


export const CertificationText = styled(Typography.Text)`
    font-size: 12px;
    line-height: 20px;
    font-weight: 900;
    color: #000000D9 !important;
    white-space: nowrap;
    font-family: 'Enterprise Sans VF';
    display: flex;
    align-items: center;
`;

export const renderCertification = (certificationScore) => {
    return (
        <>
            <CertificationText>Mesh Certification Score: </CertificationText>
            <RenderStarRate value={certificationScore} isSmallFont={true} />
        </>
    );
};
