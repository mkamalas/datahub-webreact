import React from 'react';
import { Button, Modal } from 'antd';
import styled from 'styled-components';
import { CloseCircleOutlined, ExclamationCircleOutlined } from '@ant-design/icons';

const StyledWarningContainer = styled.div`
    max-width: 600px;
    max-height: 400px;
    padding: 0px;
    overflow-y: scroll;
    ::-webkit-scrollbar {
        display: none;
    }
`;

const StyledCloseButton = styled(Button)`
    background-color: #0066f5;
    color: white;
    border: 1px solid #0066f5;
    box-shadow: 0px 2px 0px 0px #0000000a;
    border-radius: 360px;
`;

const StyledAlertContainer = styled.div`
    margin-bottom: 30px;
    padding-left: 20px;
`;

const StyledWarningMessages = styled.h1`
    color: #000000d9;
    font-family: 'Graphik UHG';
    font-size: 15px;
    font-weight: 600;
    line-height: 22px;
    letter-spacing: 0em;
    text-align: left;
`;

const StyledWarningInfo = styled.p`
    color: #000000d9;
    font-family: 'Graphik UHG';
    font-size: 14px;
    font-weight: 400;
    line-height: 22px;
    letter-spacing: 0em;
    text-align: left;
`;

const StyledHeaderContainer = styled.div`
    position: sticky;
    display: flex;
    align-content: center;
    top: 0;
    padding-bottom: 16px;
    background-color: white;
    width: 100%;
    margin-bottom: 10px;
`;

// Add props interface
interface CSVUploadWarningModalProps {
    visible: boolean;
    handleClose: () => void;
    warningList: any;
    warningMessage: any;
    summaryMessage: any,
    handleCancel: () => void;
}
export const CSVUploadWarningModal = ({ visible, handleClose, handleCancel, warningList, warningMessage, summaryMessage }: CSVUploadWarningModalProps) => {
    return (
        <Modal
            centered
            open={visible}
            closable={false}
            footer={[
                <StyledCloseButton onClick={handleClose} key="back">
                    Yes
                </StyledCloseButton>,
                <StyledCloseButton onClick={handleCancel} key="back">
                    No, cancel this action
                </StyledCloseButton>,
            ]}
            width={600}
        >
            <StyledWarningContainer>
                <StyledHeaderContainer>
                    <span style={{ margin: 'auto 0px' }}>
                        <ExclamationCircleOutlined style={{ fontSize: '28px', color: 'red' }} />
                    </span>
                    <span
                        style={{
                            marginLeft: '10px',
                            fontSize: '28px',
                            fontWeight: 650,
                        }}
                    >
                        Warning
                    </span>
                </StyledHeaderContainer>
                    {Object.keys(warningList).map((key) => {
                        if (Boolean(!warningList[key]) && warningMessage) {
                            return (
                                <StyledAlertContainer key={key}>
                                    <StyledWarningMessages>{warningMessage}</StyledWarningMessages>
                                    {summaryMessage && (
                                        <StyledWarningInfo>{summaryMessage}</StyledWarningInfo>
                                    )}
                                </StyledAlertContainer>
                            );
                        }
                        return null;
                    })}
            </StyledWarningContainer>
        </Modal>
    );
};
