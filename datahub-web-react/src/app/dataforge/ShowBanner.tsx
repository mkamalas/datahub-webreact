import React from 'react';
import { CloseCircleFilled } from '@ant-design/icons';
import styled from 'styled-components/macro';
import { Button } from 'antd';
import { useHistory } from 'react-router-dom';

const BannerTitleDiv = styled.div`
    display: flex;
    flex-direction: row;
    border-radius: 2px;
    background-color: #FFF1F0;
    margin-left: 30px;
    margin-top: 16px;
    margin-bottom: 10px;
    border: 1px solid #FFCCC7;
`;
const BannerIconDiv = styled.div`
    align-self: center;
`;
const StyledInfoCircleFilled = styled(CloseCircleFilled)`
    color: #FF4D4F;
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

export const ShowBanner = (text) => {
     let filterTagString = text?.tagsList?.join(',') || '';
     if (filterTagString) {
        filterTagString = `/user/${text?.user}/owner%20of?filter__entityType___false___EQUAL___1=DATASET&filter_tags___false___EQUAL___0=${filterTagString}&page=1&unionType=0`;
    }
    const history = useHistory();
    return (
        <>
            <BannerTitleDiv style={{width: text?.panelWidth}}>   
                <BannerIconDiv> <StyledInfoCircleFilled /> </BannerIconDiv>
                <StyledContentDiv>
                    {text?.text}
                    <Button type="link">
                        <span 
                                className="featureLink" 
                                style={{ color: "0066F5" }} 
                                hidden={!text?.tagsList}  
                                onClick={() => {
                                    window?.location?.href.replace(window?.location?.origin, "") !== filterTagString ? history.push(filterTagString) : null;
                                }} >
                                <>{text?.link}</>
                            </span>
                    </Button>
                </StyledContentDiv>
            </BannerTitleDiv>
        </>
    );
};
