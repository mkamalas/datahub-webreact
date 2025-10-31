/* eslint-disable eqeqeq */
import styled from 'styled-components/macro';

export const FormDivider = styled.div<{ height: string; width?: string }>`
    padding: 24px;
    gap: 24px;
    width: ${(props) => (props.width == null ? '100%' : props.width)};
    height: ${(props) => props.height};
    background: #ffffff;
    box-shadow: 0px 0px 10px rgba(0, 0, 0, 0.15);
    order: 0;
    margin: 32px auto 32px auto;
    top: 160px;
    height: auto;
`;

// 196 309 1033 309
