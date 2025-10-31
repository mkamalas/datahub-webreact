import React from 'react';
import { Tooltip } from 'antd'; 
import { QuestionCircleOutlined } from '@ant-design/icons';
import styled from 'styled-components/macro';

const QuestionIcon = styled(QuestionCircleOutlined)`
    svg {
        height: 14px;
        width: 14px;
        margin-top: -4px;
    }
`;
const msg = () =>  { return (<div>Direct Identifiers – An attribute that relates directly to an individual such as Names, SSNs, biometrics, addresses, or telephone numbers.<br/> Some direct identifiers such as SSNs may be more sensitive due to the fact that their unintended disclosure will likely trigger breach notification laws and may be used directly for purposes such as identity theft.</div>)};

export const QuestionIconToolTip = () => {
    return (
         <>
              <Tooltip placement='right' title={msg} overlayStyle={{maxWidth: '600px'}}>
                <QuestionIcon />
             </Tooltip>
         </>
    )
}