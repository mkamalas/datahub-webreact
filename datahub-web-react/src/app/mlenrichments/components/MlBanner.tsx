import React from 'react';
import { InfoCircleFilled } from '@ant-design/icons';
import styled from 'styled-components/macro';

const BannerTitleDiv = styled.div`
    display: flex;
    flex-direction: row;
    background-color: #E6F7FF;
    width: 82.8%;
    height: 60px;
    margin-left: 30px;
    margin-top: 16px;
    margin-bottom: -8px;
    border: 1px solid #1890FF;
`;
const BannerIconDiv = styled.div`
    align-self: center;
`;
const StyledInfoCircleFilled = styled(InfoCircleFilled)`
    color: #1890FF;
    height: 22px;
    padding-right: 16px;
    padding-left: 16px;
`;
const StyledContentDiv = styled.div`
    align-self: center;
    font: 'Enterprise Sans VF';
    font-weight: 400;
    font-size: 14px;
`;
export const MlBanner = () => {
    return (
        <>
            <BannerTitleDiv>   
                <BannerIconDiv> <StyledInfoCircleFilled /> </BannerIconDiv>
                <StyledContentDiv>
                    Currently this prediction is being processed.
                    <br />
                    Predicted values will be shown here once the prediction is ready.
                </StyledContentDiv>
            </BannerTitleDiv>
        </>
    );
};
