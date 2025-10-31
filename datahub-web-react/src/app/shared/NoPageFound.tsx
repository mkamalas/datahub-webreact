import { Button } from 'antd';
import React from 'react';
import { useHistory } from 'react-router';
import styled from 'styled-components';

const MainContainer = styled.div`
    height: 100vh;
    display: flex;
    justify-content: center;
    align-items: center;
`;

const PageNotFoundContainer = styled.div`
    max-width: 520px;
    width: 100%;
    line-height: 1.4;
    text-align: center;
`;

const PageNotFoundTextContainer = styled.div`
    position: relative;
    height: 240px;
`;

const NumberContainer = styled.h1`
    position: absolute !important;
    left: 50% !important;
    top: 50% !important;
    transform: translate(-50%, -50%) !important;
    font-size: 252px !important;
    font-weight: 900 !important;
    margin: 0px !important;
    color: #262626 !important;
    text-transform: uppercase;
    letter-spacing: -40px !important;
    margin-left: -20px !important;
`;

const Number = styled.span`
    text-shadow: -8px 0px 0px #fff;
`;

const SubTitle = styled.h2`
    font-size: 20px !important;
    font-weight: 400 !important;
    text-transform: uppercase;
    color: #000 !important;
    margin-top: 0px !important;
    margin-bottom: 25px !important;
`;

export const NoPageFound = () => {
    const history = useHistory();

    const goToHomepage = () => {
        history.replace('/');
    };

    return (
        <MainContainer>
            <PageNotFoundContainer>
                <PageNotFoundTextContainer>
                    <NumberContainer>
                        <Number>4</Number>
                        <Number>0</Number>
                        <Number>4</Number>
                    </NumberContainer>
                </PageNotFoundTextContainer>
                <SubTitle>The page you requested was not found</SubTitle>
                <Button onClick={goToHomepage}>Back to Home</Button>
            </PageNotFoundContainer>
        </MainContainer>
    );
};
